export const PERMITTED_ADMIN_EMAIL = 'printedbymicahdev@gmail.com';

export function isPermittedAdminEmail(email?: string | null): boolean {
  return (email ?? '').trim().toLowerCase() === PERMITTED_ADMIN_EMAIL;
}
