// In-browser fake backend so the UI can be built before FastAPI exists.
// Mirrors the endpoint shapes in PLAN.md and enforces the same rules the real
// API must: role checks, vendor-scoped access (no IDOR), server-side prices,
// a status state machine, and all-or-nothing multi-vendor checkout.
import type {
  AdminVendor,
  CreateOrderBody,
  CreateOrderResult,
  MenuItem,
  MenuItemInput,
  NewVendorBody,
  Order,
  OrderStatus,
  PasswordChangeBody,
  ShopPatch,
  StaffLoginBody,
  StaffUser,
  User,
  VendorOrder,
} from '@/lib/types';
import { MAX_CART_VENDORS } from '@/lib/types';
import {
  MOCK_OTP,
  MOCK_TOTP,
  clearSession,
  getSession,
  isToday,
  readDb,
  setSession,
  uid,
  writeDb,
  type DB,
  type DbOrder,
  type DbStaff,
  type DbVendor,
} from './db';

type Req = { url: string; method: string; body?: unknown };
type Res = { status: number; data: unknown };

const ok = (data: unknown, status = 200): Res => ({ status, data });
const err = (status: number, detail: string): Res => ({
  status,
  data: { detail },
});

let otpPending: string | null = null;

const maskStudent = (phone: string) => `Student ··${phone.slice(-3)}`;

function toVendorOrder(o: DbOrder): VendorOrder {
  // never send the full phone to staff
  const { student_phone, ...rest } = o;
  return { ...rest, student_label: maskStudent(student_phone) };
}

function toStudentOrder(o: DbOrder): Order {
  const { student_phone: _sp, ...rest } = o;
  return rest;
}

function staffUser(s: DbStaff): StaffUser {
  return {
    id: s.id,
    username: s.username,
    name: s.name,
    role: s.role,
    must_change_password: !!s.must_change_password,
  };
}

function audit(
  db: DB,
  actor: string,
  action: string,
  entity: string,
  detail?: string
) {
  db.audit.unshift({
    id: uid(),
    at: new Date().toISOString(),
    actor,
    action,
    entity,
    detail,
  });
  db.audit = db.audit.slice(0, 500);
}

function publicVendor(v: DbVendor) {
  const { token_prefix: _t, is_active: _a, ...rest } = v;
  return rest;
}

function vendorStats(db: DB, vendorId: string) {
  const today = db.orders.filter(
    (o) => o.vendor.id === vendorId && o.token_no && isToday(o.created_at)
  );
  const counted = today.filter(
    (o) => !['cancelled', 'refunded'].includes(o.status)
  );
  return {
    orders_today: counted.length,
    revenue_today_paise: counted
      .filter((o) => o.payment_status === 'paid')
      .reduce((s, o) => s + o.total_paise, 0),
    open_orders: today.filter((o) =>
      ['awaiting_payment', 'confirmed', 'preparing', 'ready'].includes(o.status)
    ).length,
  };
}

function adminVendor(db: DB, v: DbVendor): AdminVendor {
  const st = vendorStats(db, v.id);
  const staff = db.staff.find((s) => s.vendor_id === v.id);
  return {
    ...v,
    username: staff?.username ?? '—',
    orders_today: st.orders_today,
    revenue_today_paise: st.revenue_today_paise,
  };
}

// Temp password + authenticator key the admin hands to a vendor (create / reset).
function newCredentials(username: string) {
  const temp = Array.from(crypto.getRandomValues(new Uint8Array(12)))
    .map((x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31])
    .join('')
    .replace(/(.{3})(?!$)/g, '$1-');
  const secret = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((x) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[x % 32])
    .join('');
  const uri = `otpauth://totp/PESU%20Food%20Court:${username}?secret=${secret}&issuer=PESU%20Food%20Court`;
  return { temp, secret, uri };
}

// --- validation helpers (the real API uses Pydantic with extra="forbid") ---
function validMenuInput(b: unknown): MenuItemInput | null {
  const x = b as MenuItemInput;
  if (!x || typeof x.name !== 'string') return null;
  const name = x.name.trim();
  const category = (x.category ?? '').trim();
  if (name.length < 2 || name.length > 60) return null;
  if (category.length < 2 || category.length > 30) return null;
  if (
    !Number.isInteger(x.price_paise) ||
    x.price_paise < 100 ||
    x.price_paise > 500_000
  )
    return null;
  if ((x.description ?? '').length > 140) return null;
  return {
    name,
    category,
    description: x.description?.trim() || undefined,
    price_paise: x.price_paise,
    is_veg: !!x.is_veg,
    is_available: !!x.is_available,
  };
}

function nextToken(db: DB, v: DbVendor) {
  const n =
    db.orders.filter(
      (o) => o.vendor.id === v.id && o.token_no && isToday(o.created_at)
    ).length + 1;
  return `${v.token_prefix}-${String(n).padStart(3, '0')}`;
}

// Allowed vendor transitions. collect + mark-paid have their own endpoints.
const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  awaiting_payment: ['cancelled'],
};

export async function handle(req: Req): Promise<Res> {
  await new Promise((r) => setTimeout(r, 150 + Math.random() * 200));
  const path = req.url.replace(/^\/+/, '').split('?')[0];
  const query = new URLSearchParams(req.url.split('?')[1] ?? '');
  const m = req.method.toUpperCase();
  const db = readDb();
  const save = () => writeDb(db);

  // ---------------- student auth ----------------
  if (m === 'POST' && path === 'auth/otp/request') {
    otpPending = (req.body as { phone: string }).phone;
    console.info('[mock] OTP for', otpPending, 'is', MOCK_OTP);
    return ok({ ok: true, resend_after: 30 }, 202);
  }
  if (m === 'POST' && path === 'auth/otp/verify') {
    const b = req.body as { phone: string; code: string };
    if (b.phone !== otpPending || b.code !== MOCK_OTP)
      return err(400, 'Invalid or expired code');
    setSession('student', b.phone);
    const user: User = {
      id: b.phone,
      phone: b.phone,
      name: null,
      role: 'student',
    };
    return ok(user);
  }
  if (m === 'GET' && path === 'auth/me') {
    const phone = getSession('student');
    return phone
      ? ok({ id: phone, phone, name: null, role: 'student' } satisfies User)
      : err(401, 'Not authenticated');
  }
  if (m === 'POST' && path === 'auth/logout') {
    clearSession('student');
    return ok(null, 204);
  }
  if (m === 'POST' && path === 'auth/refresh') return err(401, 'No session');

  // ---------------- staff auth ----------------
  if (m === 'POST' && path === 'auth/staff/login') {
    const b = req.body as StaffLoginBody;
    const s = db.staff.find(
      (x) => x.username === b.username?.trim().toLowerCase()
    );
    // same message for every failure — don't reveal which part was wrong
    if (!s || s.password !== b.password || b.totp !== MOCK_TOTP || !s.is_active)
      return err(401, 'Incorrect username, password or code');
    setSession(s.role, s.id);
    audit(db, s.username, 'auth.login', s.role);
    save();
    return ok(staffUser(s));
  }
  if (m === 'POST' && (path === 'vendor/logout' || path === 'admin/logout')) {
    clearSession(path.startsWith('vendor') ? 'vendor' : 'admin');
    return ok(null, 204);
  }
  if (m === 'POST' && path === 'auth/staff/password') {
    const ids = [getSession('vendor'), getSession('admin')];
    const s = db.staff.find((x) => ids.includes(x.id) && x.is_active);
    if (!s) return err(401, 'Not authenticated');
    const b = req.body as PasswordChangeBody;
    if (b.current_password !== s.password)
      return err(400, 'Current password is wrong');
    const pw = b.new_password ?? '';
    if (pw.length < 10) return err(422, 'Use at least 10 characters');
    if (pw === s.password)
      return err(422, 'Pick a password different from the current one');
    if (pw.toLowerCase().includes(s.username))
      return err(422, 'Password must not contain your username');
    s.password = pw;
    s.must_change_password = false;
    audit(db, s.username, 'auth.password_changed', s.role);
    save();
    return ok(staffUser(s));
  }

  // ---------------- public catalog ----------------
  if (m === 'GET' && path === 'vendors')
    return ok(db.vendors.filter((v) => v.is_active).map(publicVendor));

  const menuMatch = path.match(/^vendors\/([\w-]+)\/menu$/);
  if (m === 'GET' && menuMatch) {
    const v = db.vendors.find((x) => x.slug === menuMatch[1] && x.is_active);
    if (!v) return err(404, 'Not found');
    return ok({ vendor: publicVendor(v), items: db.menus[v.id] ?? [] });
  }

  if (m === 'GET' && path === 'config')
    return ok({ online_payments: true, payment_provider: 'fake' });

  // ---------------- online payment (fake gateway) ----------------
  const pm = path.match(/^orders\/([\w-]+)\/pay(\/verify)?$/);
  const fc = path.match(/^payments\/fake\/([\w-]+)\/complete$/);
  if (m === 'POST' && (pm || fc)) {
    const phone = getSession('student');
    if (!phone) return err(401, 'Not authenticated');
    if (fc)
      return ok({
        razorpay_order_id: fc[1],
        razorpay_payment_id: `pay_${uid().slice(0, 8)}`,
        razorpay_signature: 'mock',
      });
    const o = db.orders.find((x) => x.id === pm![1] && x.student_phone === phone);
    if (!o) return err(404, 'Order not found');
    if (!pm![2]) {
      if (o.status !== 'pending_payment')
        return err(409, 'This order doesn’t need payment');
      return ok({
        provider: 'fake',
        key_id: 'fake_key',
        provider_order_id: `order_${o.id.slice(0, 8)}`,
        amount_paise: o.total_paise,
        currency: 'INR',
        name: 'PESU Food Court',
        description: `Order at ${o.vendor.name}`,
        prefill_contact: phone,
      });
    }
    if (o.status === 'pending_payment') {
      const v = db.vendors.find((x) => x.id === o.vendor.id)!;
      o.token_no = nextToken(db, v);
      o.status = 'confirmed';
      o.payment_status = 'paid';
      save();
    }
    return ok(toStudentOrder(o));
  }

  // ---------------- student orders ----------------
  if (path === 'orders' || path.startsWith('orders/')) {
    const phone = getSession('student');
    if (!phone) return err(401, 'Not authenticated');

    if (m === 'POST' && path === 'orders') {
      const b = req.body as CreateOrderBody;
      const conflict = (
        status: number,
        detail: string,
        vendor_id?: string,
        item_id?: string
      ): Res => ({
        status,
        data: { detail, vendor_id, item_id },
      });
      if (typeof b?.idempotency_key !== 'string' || !b.idempotency_key)
        return err(422, 'Bad request');
      // Idempotent: a retried checkout returns the orders it already created.
      const prior = db.orders.filter(
        (o) => o.group_id === b.idempotency_key && o.student_phone === phone
      );
      if (prior.length)
        return ok({
          group_id: b.idempotency_key,
          orders: prior.map(toStudentOrder),
        } satisfies CreateOrderResult);
      if (!['counter', 'online'].includes(b.payment_mode))
        return err(422, 'Bad payment mode');
      if (
        !Array.isArray(b.groups) ||
        b.groups.length < 1 ||
        b.groups.length > MAX_CART_VENDORS
      )
        return err(
          422,
          `You can order from up to ${MAX_CART_VENDORS} counters at once`
        );
      if (new Set(b.groups.map((g) => g.vendor_id)).size !== b.groups.length)
        return err(422, 'Bad request');

      // Pass 1: validate every vendor + item. Nothing is written unless all pass.
      const planned: { v: DbVendor; lines: Order['items'] }[] = [];
      for (const g of b.groups) {
        const v = db.vendors.find((x) => x.id === g.vendor_id && x.is_active);
        if (!v)
          return conflict(
            409,
            'A counter in your cart no longer exists',
            g.vendor_id
          );
        if (!v.is_open)
          return conflict(409, `${v.name} is closed right now`, v.id);
        if (
          !Array.isArray(g.items) ||
          g.items.length < 1 ||
          g.items.length > 30
        )
          return err(422, 'Bad request');
        const menu = db.menus[v.id] ?? [];
        const lines: Order['items'] = [];
        for (const l of g.items) {
          const mi = menu.find((x) => x.id === l.menu_item_id);
          if (!mi || !mi.is_available)
            return conflict(
              409,
              `${mi?.name ?? 'An item'} at ${v.name} just sold out`,
              v.id,
              l.menu_item_id
            );
          lines.push({
            menu_item_id: mi.id,
            name: mi.name,
            unit_price_paise: mi.price_paise, // server price, never client
            qty: Math.min(20, Math.max(1, Math.floor(Number(l.qty) || 1))),
          });
        }
        planned.push({ v, lines });
      }

      // Pass 2: create one order per vendor, each with its own token.
      const now = new Date().toISOString();
      const created: DbOrder[] = planned.map(({ v, lines }) => {
        const online = b.payment_mode === 'online';
        const order: DbOrder = {
          id: uid(),
          group_id: b.idempotency_key,
          vendor: { id: v.id, slug: v.slug, name: v.name },
          // online: token only after payment (see orders/{id}/pay/verify)
          token_no: online ? null : nextToken(db, v),
          status: online ? 'pending_payment' : 'awaiting_payment',
          payment_mode: b.payment_mode,
          payment_status: 'unpaid',
          total_paise: lines.reduce(
            (s, l) => s + l.unit_price_paise * l.qty,
            0
          ),
          items: lines,
          created_at: now,
          ready_at: null,
          student_phone: phone,
        };
        db.orders.unshift(order);
        return order;
      });
      save();
      return ok(
        {
          group_id: b.idempotency_key,
          orders: created.map(toStudentOrder),
        } satisfies CreateOrderResult,
        201
      );
    }
    if (m === 'GET' && path === 'orders/me')
      return ok(
        db.orders.filter((o) => o.student_phone === phone).map(toStudentOrder)
      );

    const om = path.match(/^orders\/([\w-]+)$/);
    if (m === 'GET' && om) {
      // object-level check: only the owner gets it (404, not 403 — don't leak existence)
      const o = db.orders.find(
        (x) => x.id === om[1] && x.student_phone === phone
      );
      return o ? ok(toStudentOrder(o)) : err(404, 'Order not found');
    }
  }

  // ---------------- vendor console ----------------
  if (path.startsWith('vendor/')) {
    const sid = getSession('vendor');
    const staff = db.staff.find(
      (s) => s.id === sid && s.role === 'vendor' && s.is_active
    );
    const vendor = db.vendors.find(
      (v) => v.id === staff?.vendor_id && v.is_active
    );
    if (!staff || !vendor) return err(401, 'Not authenticated');
    if (staff.must_change_password && path !== 'vendor/me')
      return err(403, 'Password change required');
    const who = staff.username;

    if (m === 'GET' && path === 'vendor/me')
      return ok({ user: staffUser(staff), vendor: publicVendor(vendor) });

    if (m === 'GET' && path === 'vendor/stats')
      return ok(vendorStats(db, vendor.id));

    if (m === 'PATCH' && path === 'vendor/shop') {
      const b = req.body as ShopPatch;
      if (b.is_open !== undefined) vendor.is_open = !!b.is_open;
      if (b.prep_minutes !== undefined) {
        const p = Number(b.prep_minutes);
        if (!Number.isInteger(p) || p < 1 || p > 90)
          return err(422, 'Prep time must be 1–90 minutes');
        vendor.prep_minutes = p;
      }
      if (b.tagline !== undefined) {
        if (String(b.tagline).length > 60)
          return err(422, 'Tagline is too long');
        vendor.tagline = String(b.tagline).trim();
      }
      audit(db, who, 'shop.update', vendor.name, JSON.stringify(b));
      save();
      return ok(publicVendor(vendor));
    }

    if (m === 'GET' && path === 'vendor/orders') {
      const list = db.orders
        .filter(
          (o) => o.vendor.id === vendor.id && o.token_no && isToday(o.created_at)
        )
        .map(toVendorOrder);
      return ok(list);
    }

    const so = path.match(
      /^vendor\/orders\/([\w-]+)\/(status|mark-paid|collect)$/
    );
    if (so) {
      // vendor-scoped lookup — another vendor's order id is simply "not found"
      const o = db.orders.find(
        (x) => x.id === so[1] && x.vendor.id === vendor.id && x.token_no
      );
      if (!o) return err(404, 'Order not found');
      if (m === 'PATCH' && so[2] === 'status') {
        const to = (req.body as { status: OrderStatus }).status;
        if (!NEXT[o.status]?.includes(to))
          return err(409, `Can’t move an order from ${o.status} to ${to}`);
        if (to === 'cancelled' && o.payment_status === 'paid')
          o.payment_status = 'refunded';
        o.status = to;
        if (to === 'ready') o.ready_at = new Date().toISOString();
        audit(db, who, `order.${to}`, o.token_no ?? o.id);
        save();
        return ok(toVendorOrder(o));
      }
      if (m === 'POST' && so[2] === 'mark-paid') {
        if (o.status !== 'awaiting_payment')
          return err(409, 'Order is not awaiting payment');
        o.payment_status = 'paid';
        o.status = 'confirmed';
        audit(
          db,
          who,
          'order.mark_paid',
          o.token_no ?? o.id,
          `₹${o.total_paise / 100}`
        );
        save();
        return ok(toVendorOrder(o));
      }
      if (m === 'POST' && so[2] === 'collect') {
        if (o.status !== 'ready') return err(409, 'Order is not ready yet');
        o.status = 'collected';
        // who handed it over + when, so a wrong hand-over is traceable
        audit(
          db,
          who,
          'order.collected',
          o.token_no ?? o.id,
          maskStudent(o.student_phone)
        );
        save();
        return ok(toVendorOrder(o));
      }
    }

    if (m === 'GET' && path === 'vendor/menu')
      return ok(db.menus[vendor.id] ?? []);
    if (m === 'POST' && path === 'vendor/menu') {
      const input = validMenuInput(req.body);
      if (!input) return err(422, 'Check the item details');
      const item: MenuItem = { id: uid(), vendor_id: vendor.id, ...input };
      (db.menus[vendor.id] ??= []).push(item);
      audit(db, who, 'menu.create', item.name, `₹${item.price_paise / 100}`);
      save();
      return ok(item, 201);
    }
    const mi = path.match(/^vendor\/menu\/([\w-]+)$/);
    if (mi) {
      const list = db.menus[vendor.id] ?? [];
      const idx = list.findIndex((x) => x.id === mi[1]);
      if (idx < 0) return err(404, 'Item not found');
      if (m === 'PATCH') {
        const merged = validMenuInput({
          ...list[idx],
          ...(req.body as object),
        });
        if (!merged) return err(422, 'Check the item details');
        const before = list[idx];
        list[idx] = { ...before, ...merged };
        const detail =
          before.price_paise !== merged.price_paise
            ? `price ₹${before.price_paise / 100} → ₹${merged.price_paise / 100}`
            : before.is_available !== merged.is_available
              ? merged.is_available
                ? 'available'
                : 'sold out'
              : undefined;
        audit(db, who, 'menu.update', merged.name, detail);
        save();
        return ok(list[idx]);
      }
      if (m === 'DELETE') {
        const [gone] = list.splice(idx, 1);
        audit(db, who, 'menu.delete', gone.name);
        save();
        return ok(null, 204);
      }
    }
  }

  // ---------------- admin ----------------
  if (path.startsWith('admin/')) {
    const sid = getSession('admin');
    const admin = db.staff.find(
      (s) => s.id === sid && s.role === 'admin' && s.is_active
    );
    if (!admin) return err(401, 'Not authenticated');
    if (admin.must_change_password && path !== 'admin/me')
      return err(403, 'Password change required');
    const who = admin.username;

    if (m === 'GET' && path === 'admin/me') return ok(staffUser(admin));
    if (m === 'GET' && path === 'admin/vendors')
      return ok(db.vendors.map((v) => adminVendor(db, v)));

    if (m === 'POST' && path === 'admin/vendors') {
      const b = req.body as NewVendorBody;
      const name = b.name?.trim() ?? '';
      const slug = b.slug?.trim().toLowerCase() ?? '';
      const prefix = b.token_prefix?.trim().toUpperCase() ?? '';
      const username = b.username?.trim().toLowerCase() ?? '';
      if (name.length < 2 || name.length > 40)
        return err(422, 'Name must be 2–40 characters');
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
        return err(422, 'Slug: lowercase letters, numbers, dashes');
      if (!/^[A-Z]{3}$/.test(prefix))
        return err(422, 'Token prefix must be 3 letters');
      if (!/^[a-z][a-z0-9_]{2,19}$/.test(username))
        return err(422, 'Username: 3–20 letters, numbers, _');
      if (db.vendors.some((v) => v.slug === slug))
        return err(409, 'That slug is taken');
      if (db.vendors.some((v) => v.token_prefix === prefix))
        return err(409, 'That token prefix is taken');
      if (db.staff.some((s) => s.username === username))
        return err(409, 'That username is taken');
      const v: DbVendor = {
        id: uid(),
        slug,
        name,
        image_url: '/images/foodImage.png',
        is_open: false,
        prep_minutes: 10,
        tagline: '',
        token_prefix: prefix,
        is_active: true,
      };
      const { temp, secret, uri } = newCredentials(username);
      db.vendors.push(v);
      db.menus[v.id] = [];
      db.staff.push({
        id: uid(),
        username,
        password: temp,
        name: `${name} staff`,
        role: 'vendor',
        vendor_id: v.id,
        is_active: true,
        must_change_password: true,
      });
      audit(db, who, 'vendor.create', name, `@${username} · ${prefix}`);
      save();
      return ok(
        {
          vendor: adminVendor(db, v),
          temp_password: temp,
          totp_secret: secret,
          otpauth_uri: uri,
        },
        201
      );
    }

    const reset = path.match(/^admin\/vendors\/([\w-]+)\/reset-login$/);
    if (m === 'POST' && reset) {
      const v = db.vendors.find((x) => x.id === reset[1]);
      if (!v) return err(404, 'Vendor not found');
      const s = db.staff.find((x) => x.vendor_id === v.id);
      if (!s) return err(409, 'This vendor has no staff login');
      const { temp, secret, uri } = newCredentials(s.username);
      s.password = temp;
      s.must_change_password = true;
      if (getSession('vendor') === s.id) clearSession('vendor'); // signed out
      audit(db, who, 'vendor.reset_login', v.name, `@${s.username}`);
      save();
      return ok({
        vendor: adminVendor(db, v),
        temp_password: temp,
        totp_secret: secret,
        otpauth_uri: uri,
      });
    }

    const av = path.match(/^admin\/vendors\/([\w-]+)$/);
    if (m === 'PATCH' && av) {
      const v = db.vendors.find((x) => x.id === av[1]);
      if (!v) return err(404, 'Vendor not found');
      const b = req.body as { is_active?: boolean };
      if (typeof b.is_active === 'boolean') {
        v.is_active = b.is_active;
        if (!b.is_active) v.is_open = false;
        db.staff
          .filter((s) => s.vendor_id === v.id)
          .forEach((s) => (s.is_active = b.is_active!));
        audit(
          db,
          who,
          b.is_active ? 'vendor.enable' : 'vendor.disable',
          v.name
        );
      }
      save();
      return ok(adminVendor(db, v));
    }

    if (m === 'GET' && path === 'admin/orders') {
      const vendorId = query.get('vendor');
      const status = query.get('status');
      const list = db.orders
        .filter(
          (o) =>
            (!vendorId || o.vendor.id === vendorId) &&
            (!status || o.status === status)
        )
        .slice(0, 200)
        .map(toVendorOrder);
      return ok(list);
    }
    const ao = path.match(/^admin\/orders\/([\w-]+)\/(refund|cancel)$/);
    if (m === 'POST' && ao) {
      const o = db.orders.find((x) => x.id === ao[1]);
      if (!o) return err(404, 'Order not found');
      if (ao[2] === 'refund') {
        if (o.payment_status !== 'paid')
          return err(409, 'Only paid orders can be refunded');
        o.payment_status = 'refunded';
        o.status = 'refunded';
      } else {
        if (['collected', 'cancelled', 'refunded'].includes(o.status))
          return err(409, 'Order is already closed');
        if (o.payment_status === 'paid')
          return err(409, 'Paid order — refund it instead');
        o.status = 'cancelled';
      }
      audit(
        db,
        who,
        `order.${ao[2]}`,
        `${o.vendor.name} ${o.token_no}`,
        `₹${o.total_paise / 100}`
      );
      save();
      return ok(toVendorOrder(o));
    }
    if (m === 'GET' && path === 'admin/audit')
      return ok(db.audit.slice(0, 200));
  }

  return err(404, `No mock for ${m} ${path}`);
}
