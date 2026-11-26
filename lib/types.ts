// DTOs mirror the backend data model in PLAN.md. Money is always integer paise.

export type Vendor = {
  id: string;
  slug: string;
  name: string;
  image_url: string;
  is_open: boolean;
  tagline?: string;
  prep_minutes?: number;
};

export type MenuItem = {
  id: string;
  vendor_id: string;
  name: string;
  description?: string;
  price_paise: number;
  is_available: boolean;
  image_url?: string;
  category: string;
  is_veg?: boolean;
};

export type VendorMenu = {
  vendor: Vendor;
  items: MenuItem[];
};

export type OrderStatus =
  | 'pending_payment'
  | 'awaiting_payment'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'collected'
  | 'cancelled'
  | 'refunded';

export type PaymentMode = 'online' | 'counter';

export type OrderLine = {
  menu_item_id: string;
  name: string;
  unit_price_paise: number;
  qty: number;
};

export type Order = {
  id: string;
  vendor: Pick<Vendor, 'id' | 'slug' | 'name'>;
  token_no: string | null;
  // Orders placed together from one cart (one order per vendor) share this.
  group_id: string | null;
  status: OrderStatus;
  payment_mode: PaymentMode;
  payment_status: 'unpaid' | 'paid' | 'refunded';
  total_paise: number;
  items: OrderLine[];
  created_at: string;
  ready_at: string | null;
};

export type User = {
  id: string;
  phone: string;
  name: string | null;
  role: 'student' | 'vendor' | 'admin';
};

// Request bodies. Note: no prices — server computes totals.
// One cart can hold several vendors; the server creates one order per vendor
// (each with its own token) or none at all if any vendor/item fails.
export const MAX_CART_VENDORS = 4;

export type CreateOrderBody = {
  groups: { vendor_id: string; items: { menu_item_id: string; qty: number }[] }[];
  payment_mode: PaymentMode;
  idempotency_key: string;
};

export type CreateOrderResult = { group_id: string; orders: Order[] };

// ---- Online payment (one payment per order) ----
export type AppConfig = { online_payments: boolean; payment_provider: 'fake' | 'razorpay' };

// What Razorpay Checkout needs. The amount is the server's, never the cart's.
export type PayInfo = {
  provider: 'fake' | 'razorpay';
  key_id: string;
  provider_order_id: string;
  amount_paise: number;
  currency: string;
  name: string;
  description: string;
  prefill_contact: string | null;
};

// What Checkout hands back; the server re-checks it with Razorpay.
export type PayVerifyBody = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

// 409 body when checkout is rejected: says which vendor/item to fix.
export type OrderConflict = { detail: string; vendor_id?: string; item_id?: string };

export type OtpRequestBody = { phone: string };
export type OtpVerifyBody = { phone: string; code: string; remember: boolean };

// ---- Staff (vendor / admin) ----

export type StaffUser = {
  id: string;
  username: string;
  name: string;
  role: 'vendor' | 'admin';
  // true after the admin creates the account or resets its login: the
  // server refuses everything but /me until a new password is set
  must_change_password?: boolean;
};

export type PasswordChangeBody = { current_password: string; new_password: string };

export type StaffLoginBody = { username: string; password: string; totp: string };

export type VendorSession = { user: StaffUser; vendor: Vendor };

// student_label = "Student ··210" (last 3 phone digits) — lets the counter
// double-check who they're handing food to without typing anything.
export type VendorOrder = Order & { student_label: string };

export type MenuItemInput = {
  name: string;
  description?: string;
  price_paise: number;
  category: string;
  is_veg: boolean;
  is_available: boolean;
};

export type ShopPatch = Partial<Pick<Vendor, 'is_open' | 'prep_minutes' | 'tagline'>>;

export type VendorStats = {
  orders_today: number;
  revenue_today_paise: number;
  open_orders: number;
};

export type AdminVendor = Vendor & {
  username: string;
  token_prefix: string;
  is_active: boolean;
  orders_today: number;
  revenue_today_paise: number;
};

export type NewVendorBody = {
  name: string;
  slug: string;
  token_prefix: string;
  username: string;
};

export type NewVendorResult = {
  vendor: AdminVendor;
  temp_password: string;
  totp_secret: string;
  otpauth_uri: string;
};

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  entity: string;
  detail?: string;
};
