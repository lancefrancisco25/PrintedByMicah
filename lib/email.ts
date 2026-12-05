import nodemailer from 'nodemailer';

export type OrderEmailEvent =
  | 'order_placed'
  | 'shipping_quoted'
  | 'payment_verified'
  | 'payment_failed'
  | 'in_production'
  | 'ready'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export interface CustomerOrderEmailInput {
  toEmail: string;
  customerName: string;
  orderNumber: string;
  event: OrderEmailEvent;
  totalAmount?: number;
  shippingFee?: number;
  courier?: string | null;
  paymentDueAt?: string | null;
  paymentQrCodes?: Array<{
    label: string;
    payment_method: string;
    qr_image_url: string;
  }>;
  referenceNumber?: string | null;
  trackingCode?: string | null;
  trackingUrl?: string | null;
}

export interface EmailSendResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

interface EventCopy {
  subject: (orderNumber: string) => string;
  badge: string;
  headline: string;
  body: (input: CustomerOrderEmailInput) => string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPeso(amount: number | undefined): string {
  const num = Number(amount ?? 0);
  return `₱${num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatManilaDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getSafeTrackingUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

const EVENT_COPY: Record<OrderEmailEvent, EventCopy> = {
  order_placed: {
    subject: (num) => `[PrintedByMicah] Order ${num} Received — Awaiting Shipping Quote`,
    badge: 'Awaiting Shipping Fee',
    headline: 'We received your made-to-order request!',
    body: (input) =>
      `Your blank stock is reserved (${input.courier || 'selected courier'}). Micah will review your delivery details and quote your exact shipping fee next before you pay.`,
  },
  shipping_quoted: {
    subject: (num) => `[PrintedByMicah] Shipping Quoted for ${num} — Ready for Payment`,
    badge: 'Pending Payment',
    headline: 'Your shipping fee has been quoted!',
    body: (input) => {
      const due = formatManilaDate(input.paymentDueAt);
      const dueText = due ? ` Please submit your payment before ${due} (Manila time).` : '';
      return `Your shipping fee (${formatPeso(input.shippingFee)}) has been added, bringing your updated total to ${formatPeso(input.totalAmount)}. Send your cashless GCash or Bank Transfer payment and submit your reference number on your My Orders page.${dueText}`;
    },
  },
  payment_verified: {
    subject: (num) => `[PrintedByMicah] Payment Verified for ${num} — Queued for Printing`,
    badge: 'Queued',
    headline: 'Payment verified! You are in the print queue.',
    body: (input) =>
      `We verified your payment${input.referenceNumber ? ` (Ref: ${input.referenceNumber})` : ''}. Your order is now Queued for production.`,
  },
  payment_failed: {
    subject: (num) => `[PrintedByMicah] Payment Verification Issue for ${num}`,
    badge: 'Action Needed',
    headline: 'We could not verify your payment reference.',
    body: (input) =>
      `Please double-check your transfer receipt${input.referenceNumber ? ` (submitted Ref: ${input.referenceNumber})` : ''} and submit an updated reference number on your My Orders page so we can queue your order.`,
  },
  in_production: {
    subject: (num) => `[PrintedByMicah] Order ${num} is Now In Production`,
    badge: 'In Production',
    headline: 'Micah has started crafting your merch!',
    body: () =>
      'Your items are now being printed, cut, or heat-pressed in the studio. Remember, each batch is made to order with care.',
  },
  ready: {
    subject: (num) => `[PrintedByMicah] Order ${num} is Packed & Ready for Dispatch`,
    badge: 'Ready to Ship',
    headline: 'Your order is packed and ready!',
    body: (input) =>
      `Your merch is packed in protective cardboard-backed packaging and scheduled for ${input.courier || 'courier'} handoff.`,
  },
  shipped: {
    subject: (num) => `[PrintedByMicah] Order ${num} Has Shipped!`,
    badge: 'Shipped',
    headline: 'Your PrintedByMicah parcel is on the way!',
    body: (input) =>
      `Your parcel has been handed off to ${input.courier || 'your courier'}.${input.trackingCode ? ` Tracking Code: ${input.trackingCode}.` : ''}`,
  },
  completed: {
    subject: (num) => `[PrintedByMicah] Order ${num} Completed — Thank You!`,
    badge: 'Completed',
    headline: 'Thank you for supporting PrintedByMicah!',
    body: () =>
      'Your order has been marked Completed. We hope you love your custom merch — feel free to tag us @printedbymicah!',
  },
  cancelled: {
    subject: (num) => `[PrintedByMicah] Order ${num} Cancelled`,
    badge: 'Cancelled',
    headline: 'Your order has been cancelled.',
    body: () =>
      'Your order has been cancelled and any reserved blank stock has been released back into inventory.',
  },
};

function getOrdersUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') ||
    'http://localhost:3000';
  return `${base}/orders`;
}

export async function sendCustomerOrderEmail(
  input: CustomerOrderEmailInput
): Promise<EmailSendResult> {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '').trim();

  if (!gmailUser || !gmailAppPassword) {
    console.warn(
      '[PrintedByMicah Email] Skipped sending email: GMAIL_USER or GMAIL_APP_PASSWORD is not configured.'
    );
    return { sent: false, skipped: true };
  }

  const recipient = input.toEmail?.trim();
  if (!recipient) {
    return { sent: false, skipped: true };
  }

  const copy = EVENT_COPY[input.event];
  const fromName = process.env.GMAIL_FROM_NAME?.trim() || 'PrintedByMicah';
  const ordersUrl = getOrdersUrl();
  const safeTrackingUrl = getSafeTrackingUrl(input.trackingUrl);
  const safeQrs = (input.paymentQrCodes ?? [])
    .map((qr) => ({
      ...qr,
      safeUrl: getSafeTrackingUrl(qr.qr_image_url),
    }))
    .filter((qr): qr is { label: string; payment_method: string; qr_image_url: string; safeUrl: string } => Boolean(qr.safeUrl));
  const dueStr = formatManilaDate(input.paymentDueAt);

  const subject = copy.subject(input.orderNumber);
  const plainBody = copy.body(input);

  const detailRows: Array<[string, string]> = [
    ['Order Number', input.orderNumber],
    ['Status', copy.badge],
  ];
  if (input.courier) detailRows.push(['Courier', input.courier]);
  if (typeof input.shippingFee === 'number') {
    detailRows.push(['Shipping Fee', formatPeso(input.shippingFee)]);
  }
  if (typeof input.totalAmount === 'number') {
    detailRows.push(['Order Total', formatPeso(input.totalAmount)]);
  }
  if (dueStr && input.event === 'shipping_quoted') {
    detailRows.push(['Payment Deadline', `${dueStr} (Manila)`]);
  }
  if (input.trackingCode) {
    detailRows.push(['Tracking Code', input.trackingCode]);
  }

  const rowsHtml = detailRows
    .map(
      ([label, value]) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e4e4e7;font-size:12px;color:#3f3f46;font-weight:700;text-transform:uppercase;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e4e4e7;font-size:13px;color:#000000;font-weight:700;text-align:right;">${escapeHtml(value)}</td>
        </tr>`
    )
    .join('');

  const trackingButtonHtml = safeTrackingUrl
    ? `<a href="${escapeHtml(safeTrackingUrl)}" style="display:inline-block;margin-right:10px;margin-top:14px;padding:10px 20px;border-radius:9999px;border:1px solid #000000;background:#ADD0E4;color:#000000;font-weight:700;font-size:13px;text-decoration:none;">Track Parcel →</a>`
    : '';

  const qrBlockHtml =
    safeQrs.length > 0 && input.event === 'shipping_quoted'
      ? `<div style="margin-top:16px;padding:14px;border:1px solid #000000;border-radius:12px;background:#FFF9F3;text-align:center;">
          <p style="margin:0 0 10px;font-size:12px;font-weight:700;text-transform:uppercase;color:#000000;">Scan to Pay (GCash / Bank Transfer)</p>
          ${safeQrs
            .map(
              (qr) => `<div style="display:inline-block;margin:6px 10px;vertical-align:top;">
                <img src="${escapeHtml(qr.safeUrl)}" alt="${escapeHtml(qr.label)}" style="display:block;margin:0 auto;max-width:180px;max-height:180px;border-radius:8px;border:1px solid #000000;background:#FFFFFF;" />
                <p style="margin:6px 0 0;font-size:12px;font-weight:700;color:#000000;">${escapeHtml(qr.label)} (${escapeHtml(qr.payment_method)})</p>
              </div>`
            )
            .join('')}
        </div>`
      : '';

  const html = `
    <div style="background:#FFF9F3;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#000000;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #000000;border-radius:16px;overflow:hidden;">
        <div style="background:#ADD0E4;border-bottom:1px solid #000000;padding:18px 24px;">
          <div style="display:inline-block;padding:4px 10px;border-radius:9999px;border:1px solid #000000;background:#FA98A5;font-size:11px;font-weight:700;text-transform:uppercase;">
            ${escapeHtml(copy.badge)}
          </div>
          <h1 style="margin:10px 0 0;font-size:20px;line-height:1.25;color:#000000;">
            ${escapeHtml(copy.headline)}
          </h1>
        </div>
        <div style="padding:22px 24px;">
          <p style="margin:0 0 12px;font-size:14px;color:#000000;">
            Hi <strong>${escapeHtml(input.customerName || 'there')}</strong>,
          </p>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.55;color:#3f3f46;">
            ${escapeHtml(plainBody)}
          </p>
          <table style="width:100%;border-collapse:collapse;background:#FFF9F3;border:1px solid #000000;border-radius:12px;">
            ${rowsHtml}
          </table>
          ${qrBlockHtml}
          <div style="margin-top:8px;">
            ${trackingButtonHtml}
            <a href="${escapeHtml(ordersUrl)}" style="display:inline-block;margin-top:14px;padding:10px 20px;border-radius:9999px;border:1px solid #000000;background:#FA98A5;color:#000000;font-weight:700;font-size:13px;text-decoration:none;">
              View My Orders →
            </a>
          </div>
        </div>
        <div style="border-top:1px solid #e4e4e7;padding:14px 24px;font-size:12px;color:#52525b;">
          PrintedByMicah • Made-to-Order • Delivery-Only (Ships from near Katipunan, Manila • No pickups)<br />
          Questions? Reply to this email or message us on IG/FB/X @printedbymicah.
        </div>
      </div>
    </div>
  `;

  const textLines = [
    `Hi ${input.customerName || 'there'},`,
    '',
    copy.headline,
    plainBody,
    '',
    ...detailRows.map(([k, v]) => `${k}: ${v}`),
    ...(safeQrs.length > 0 && input.event === 'shipping_quoted'
      ? safeQrs.map((qr) => `${qr.label} (${qr.payment_method}) QR: ${qr.safeUrl}`)
      : []),
    ...(safeTrackingUrl ? [`Tracking Link: ${safeTrackingUrl}`] : []),
    `View My Orders: ${ordersUrl}`,
    '',
    'PrintedByMicah • Delivery-Only (Near Katipunan, Manila • No pickups)',
  ];

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailAppPassword,
      },
    });

    await transporter.sendMail({
      from: `"${fromName}" <${gmailUser}>`,
      to: recipient,
      replyTo: gmailUser,
      subject,
      text: textLines.join('\n'),
      html,
    });

    return { sent: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'SMTP delivery failed.';
    console.error('[PrintedByMicah Email] Failed to send email:', message);
    return { sent: false, error: message };
  }
}
