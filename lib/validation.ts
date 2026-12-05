import { z } from 'zod';

/**
 * Accepts common Philippine mobile formats:
 *   09171234567, +639171234567, 639171234567 (with optional spaces or dashes)
 */
const PH_MOBILE_STRIP_RE = /[\s()-]/g;
const PH_MOBILE_VALID_RE = /^(?:\+?63|0)9\d{9}$/;

export function normalizePhMobile(raw: string): string {
  const cleaned = raw.trim().replace(PH_MOBILE_STRIP_RE, '');
  if (cleaned.startsWith('+63')) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith('63') && cleaned.length === 12) {
    return `0${cleaned.slice(2)}`;
  }
  return cleaned;
}

export function isValidPhMobile(raw: string): boolean {
  const cleaned = raw.trim().replace(PH_MOBILE_STRIP_RE, '');
  return PH_MOBILE_VALID_RE.test(cleaned);
}

export const phMobileSchema = z
  .string()
  .trim()
  .refine((val) => isValidPhMobile(val), {
    message:
      'Enter a valid PH mobile number (e.g. 09171234567 or +639171234567).',
  })
  .transform((val) => normalizePhMobile(val));

export const optionalPhMobileSchema = z
  .string()
  .trim()
  .refine((val) => val === '' || isValidPhMobile(val), {
    message:
      'Enter a valid PH mobile number (e.g. 09171234567 or +639171234567).',
  })
  .transform((val) => (val === '' ? null : normalizePhMobile(val)));

export const COURIER_OPTIONS = [
  'J&T Express',
  'GrabExpress',
  'Lalamove',
] as const;

export const PAYMENT_METHODS = ['GCash', 'Bank Transfer'] as const;

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name must be 100 characters or less.'),
  phone_number: optionalPhMobileSchema,
  default_address: z
    .string()
    .trim()
    .max(500, 'Address must be 500 characters or less.')
    .transform((v) => (v === '' ? null : v)),
});

export const checkoutSchema = z.object({
  recipient_name: z
    .string()
    .trim()
    .min(2, 'Recipient name is required.')
    .max(100, 'Recipient name must be 100 characters or less.'),
  recipient_phone: phMobileSchema,
  shipping_address: z
    .string()
    .trim()
    .min(8, 'Please enter your complete delivery address.')
    .max(500, 'Shipping address must be 500 characters or less.'),
  courier: z.enum(COURIER_OPTIONS, {
    error: 'Please select J&T Express, GrabExpress, or Lalamove.',
  }),
  map_pin_or_notes: z
    .string()
    .trim()
    .max(255, 'Notes must be 255 characters or less.')
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const paymentSubmissionSchema = z.object({
  payment_method: z.enum(PAYMENT_METHODS, {
    error: 'Select GCash or Bank Transfer.',
  }),
  amount_paid: z
    .number({ error: 'Enter a valid payment amount.' })
    .positive('Amount paid must be greater than ₱0.'),
  reference_number: z
    .string()
    .trim()
    .min(4, 'Reference number must be at least 4 characters.')
    .max(100, 'Reference number must be 100 characters or less.'),
  receipt_image_url: z
    .string()
    .trim()
    .min(1, 'Please upload your payment receipt screenshot.')
    .max(500)
    .refine(
      (v) => v.startsWith('https://') || v.startsWith('http://'),
      'Receipt image URL must be a valid link.'
    ),
});
