import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type {
  AppConfig,
  PayInfo,
  PayVerifyBody,
  AdminVendor,
  AuditEntry,
  CreateOrderBody,
  CreateOrderResult,
  MenuItem,
  MenuItemInput,
  NewVendorBody,
  NewVendorResult,
  OrderStatus,
  PasswordChangeBody,
  ShopPatch,
  StaffLoginBody,
  StaffUser,
  VendorOrder,
  VendorSession,
  VendorStats,
  Order,
  OtpRequestBody,
  OtpVerifyBody,
  User,
  Vendor,
  VendorMenu,
} from '@/lib/types';

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === '1';

// Same-origin /api/v1 (Caddy in prod, Next rewrite in dev). Auth lives in
// httpOnly cookies — nothing token-like is ever read or stored in JS.
const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api/v1',
  credentials: 'include',
  prepareHeaders: (h) => {
    h.set('X-Requested-With', 'fetch'); // CSRF custom-header check
    return h;
  },
});

let refreshing: Promise<boolean> | null = null;

const realBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extra) => {
  let result = await rawBaseQuery(args, api, extra);
  const url = typeof args === 'string' ? args : args.url;
  if (result.error?.status === 401 && !url.startsWith('auth/')) {
    // single-flight refresh so parallel 401s don't rotate the token twice
    refreshing ??= Promise.resolve(
      rawBaseQuery({ url: 'auth/refresh', method: 'POST' }, api, extra),
    )
      .then((r) => !r.error)
      .finally(() => {
        refreshing = null;
      });
    if (await refreshing) result = await rawBaseQuery(args, api, extra);
  }
  return result;
};

const mockBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args) => {
  const { handle } = await import('@/mocks/handlers');
  const req =
    typeof args === 'string'
      ? { url: args, method: 'GET' }
      : { url: args.url, method: args.method ?? 'GET', body: args.body };
  try {
    const res = await handle(req);
    return res.status >= 400
      ? { error: { status: res.status, data: res.data } }
      : { data: res.data };
  } catch {
    return {
      error: { status: 409, data: { detail: 'Some items are unavailable' } },
    };
  }
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: USE_MOCKS ? mockBaseQuery : realBaseQuery,
  tagTypes: [
    'Me',
    'Vendors',
    'Menu',
    'Orders',
    'VendorMe',
    'VendorOrders',
    'VendorMenu',
    'VendorStats',
    'AdminMe',
    'AdminVendors',
    'AdminOrders',
    'Audit',
  ],
  endpoints: (b) => ({
    me: b.query<User, void>({ query: () => 'auth/me', providesTags: ['Me'] }),
    requestOtp: b.mutation<{ ok: true; resend_after: number }, OtpRequestBody>(
      { query: (body) => ({ url: 'auth/otp/request', method: 'POST', body }) },
    ),
    verifyOtp: b.mutation<User, OtpVerifyBody>({
      query: (body) => ({ url: 'auth/otp/verify', method: 'POST', body }),
      invalidatesTags: ['Me', 'Orders'],
    }),
    logout: b.mutation<void, void>({
      query: () => ({ url: 'auth/logout', method: 'POST' }),
      invalidatesTags: ['Me', 'Orders'],
    }),
    vendors: b.query<Vendor[], void>({
      query: () => 'vendors',
      providesTags: ['Vendors'],
    }),
    menu: b.query<VendorMenu, string>({
      query: (slug) => `vendors/${encodeURIComponent(slug)}/menu`,
      providesTags: (_r, _e, slug) => [{ type: 'Menu', id: slug }],
    }),
    createOrder: b.mutation<CreateOrderResult, CreateOrderBody>({
      query: (body) => ({ url: 'orders', method: 'POST', body }),
      invalidatesTags: ['Orders'],
    }),
    myOrders: b.query<Order[], void>({
      query: () => 'orders/me',
      providesTags: ['Orders'],
    }),
    order: b.query<Order, string>({
      query: (id) => `orders/${encodeURIComponent(id)}`,
      providesTags: (_r, _e, id) => [{ type: 'Orders', id }],
    }),
    appConfig: b.query<AppConfig, void>({ query: () => 'config' }),
    startPayment: b.mutation<PayInfo, string>({
      query: (id) => ({ url: `orders/${encodeURIComponent(id)}/pay`, method: 'POST' }),
    }),
    verifyPayment: b.mutation<Order, { id: string } & PayVerifyBody>({
      query: ({ id, ...body }) => ({
        url: `orders/${encodeURIComponent(id)}/pay/verify`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Orders'],
    }),
    // Dev only (fake gateway): stands in for the Razorpay popup.
    fakeCompletePayment: b.mutation<PayVerifyBody, string>({
      query: (gwOrderId) => ({
        url: `payments/fake/${encodeURIComponent(gwOrderId)}/complete`,
        method: 'POST',
      }),
    }),

    // ---------- staff ----------
    staffLogin: b.mutation<StaffUser, StaffLoginBody>({
      query: (body) => ({ url: 'auth/staff/login', method: 'POST', body }),
      invalidatesTags: ['VendorMe', 'AdminMe'],
    }),
    changeStaffPassword: b.mutation<StaffUser, PasswordChangeBody>({
      query: (body) => ({ url: 'auth/staff/password', method: 'POST', body }),
      invalidatesTags: ['VendorMe', 'AdminMe'],
    }),

    // ---------- vendor console ----------
    vendorMe: b.query<VendorSession, void>({
      query: () => 'vendor/me',
      providesTags: ['VendorMe'],
    }),
    vendorLogout: b.mutation<void, void>({
      query: () => ({ url: 'vendor/logout', method: 'POST' }),
      invalidatesTags: ['VendorMe'],
    }),
    vendorStats: b.query<VendorStats, void>({
      query: () => 'vendor/stats',
      providesTags: ['VendorStats'],
    }),
    vendorOrders: b.query<VendorOrder[], void>({
      query: () => 'vendor/orders',
      providesTags: ['VendorOrders'],
    }),
    setOrderStatus: b.mutation<VendorOrder, { id: string; status: OrderStatus }>({
      query: ({ id, status }) => ({
        url: `vendor/orders/${encodeURIComponent(id)}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['VendorOrders', 'VendorStats'],
    }),
    markPaid: b.mutation<VendorOrder, string>({
      query: (id) => ({ url: `vendor/orders/${encodeURIComponent(id)}/mark-paid`, method: 'POST' }),
      invalidatesTags: ['VendorOrders', 'VendorStats'],
    }),
    collectOrder: b.mutation<VendorOrder, string>({
      query: (id) => ({
        url: `vendor/orders/${encodeURIComponent(id)}/collect`,
        method: 'POST',
      }),
      invalidatesTags: ['VendorOrders', 'VendorStats'],
    }),
    updateShop: b.mutation<Vendor, ShopPatch>({
      query: (body) => ({ url: 'vendor/shop', method: 'PATCH', body }),
      invalidatesTags: ['VendorMe', 'Vendors'],
    }),
    vendorMenu: b.query<MenuItem[], void>({
      query: () => 'vendor/menu',
      providesTags: ['VendorMenu'],
    }),
    createMenuItem: b.mutation<MenuItem, MenuItemInput>({
      query: (body) => ({ url: 'vendor/menu', method: 'POST', body }),
      invalidatesTags: ['VendorMenu', 'Menu'],
    }),
    updateMenuItem: b.mutation<MenuItem, { id: string } & Partial<MenuItemInput>>({
      query: ({ id, ...body }) => ({
        url: `vendor/menu/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['VendorMenu', 'Menu'],
    }),
    deleteMenuItem: b.mutation<void, string>({
      query: (id) => ({ url: `vendor/menu/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: ['VendorMenu', 'Menu'],
    }),

    // ---------- admin ----------
    adminMe: b.query<StaffUser, void>({
      query: () => 'admin/me',
      providesTags: ['AdminMe'],
    }),
    adminLogout: b.mutation<void, void>({
      query: () => ({ url: 'admin/logout', method: 'POST' }),
      invalidatesTags: ['AdminMe'],
    }),
    adminVendors: b.query<AdminVendor[], void>({
      query: () => 'admin/vendors',
      providesTags: ['AdminVendors'],
    }),
    createVendor: b.mutation<NewVendorResult, NewVendorBody>({
      query: (body) => ({ url: 'admin/vendors', method: 'POST', body }),
      invalidatesTags: ['AdminVendors', 'Audit', 'Vendors'],
    }),
    updateVendor: b.mutation<AdminVendor, { id: string; is_active: boolean }>({
      query: ({ id, ...body }) => ({
        url: `admin/vendors/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['AdminVendors', 'Audit', 'Vendors'],
    }),
    // Lost phone / forgotten password: new one-time credentials, vendor signed out.
    resetVendorLogin: b.mutation<NewVendorResult, string>({
      query: (id) => ({
        url: `admin/vendors/${encodeURIComponent(id)}/reset-login`,
        method: 'POST',
      }),
      invalidatesTags: ['AdminVendors', 'Audit'],
    }),
    adminOrders: b.query<VendorOrder[], { vendor?: string; status?: string }>({
      query: ({ vendor, status }) => {
        const q = new URLSearchParams();
        if (vendor) q.set('vendor', vendor);
        if (status) q.set('status', status);
        const qs = q.toString();
        return `admin/orders${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['AdminOrders'],
    }),
    adminOrderAction: b.mutation<VendorOrder, { id: string; action: 'refund' | 'cancel' }>({
      query: ({ id, action }) => ({
        url: `admin/orders/${encodeURIComponent(id)}/${action}`,
        method: 'POST',
      }),
      invalidatesTags: ['AdminOrders', 'AdminVendors', 'Audit'],
    }),
    audit: b.query<AuditEntry[], void>({
      query: () => 'admin/audit',
      providesTags: ['Audit'],
    }),
  }),
});

export const {
  useMeQuery,
  useRequestOtpMutation,
  useVerifyOtpMutation,
  useLogoutMutation,
  useVendorsQuery,
  useMenuQuery,
  useCreateOrderMutation,
  useMyOrdersQuery,
  useOrderQuery,
  useAppConfigQuery,
  useStartPaymentMutation,
  useVerifyPaymentMutation,
  useFakeCompletePaymentMutation,
  useStaffLoginMutation,
  useVendorMeQuery,
  useVendorLogoutMutation,
  useVendorStatsQuery,
  useVendorOrdersQuery,
  useSetOrderStatusMutation,
  useMarkPaidMutation,
  useCollectOrderMutation,
  useUpdateShopMutation,
  useVendorMenuQuery,
  useCreateMenuItemMutation,
  useUpdateMenuItemMutation,
  useDeleteMenuItemMutation,
  useAdminMeQuery,
  useAdminLogoutMutation,
  useAdminVendorsQuery,
  useCreateVendorMutation,
  useUpdateVendorMutation,
  useResetVendorLoginMutation,
  useAdminOrdersQuery,
  useChangeStaffPasswordMutation,
  useAdminOrderActionMutation,
  useAuditQuery,
} = api;

export function errorMessage(e: unknown, fallback = 'Something went wrong') {
  const d = (e as { data?: { detail?: unknown } } | undefined)?.data?.detail;
  return typeof d === 'string' ? d : fallback;
}
