export const CACHE_STORE_KEY = {
  AUTH_SESSION: (user_id: string | number) => `auth:session:${user_id}`,
  AUTH_OTP_TOKEN: (token: string) => `auth:otp:${token}`,
  AUTH_OTP_RATE_LIMIT: (email: string) => `auth:otp:limit:${email}`,
  AUTH_RESET_TOKEN: (token: string) => `auth:reset:${token}`,
  RBAC_ROLE_PERMISSIONS: (role: string) => `rbac:role:${role}:permissions`,
};
