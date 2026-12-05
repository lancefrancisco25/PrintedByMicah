import { Check, XCircle } from 'lucide-react';
import { joinClasses } from '@/lib/utils';
import type { OrderStatus, PaymentStatus } from '@/types/database';
import styles from './OrderStatusTracker.module.css';

const ORDER_STEPS: Array<{ status: OrderStatus; shortLabel: string }> = [
  { status: 'Awaiting Shipping Fee', shortLabel: 'Shipping Quote' },
  { status: 'Pending Payment', shortLabel: 'Pay Order' },
  { status: 'Queued', shortLabel: 'Queued' },
  { status: 'In Production', shortLabel: 'In Production' },
  { status: 'Ready', shortLabel: 'Packed' },
  { status: 'Shipped', shortLabel: 'Shipped' },
  { status: 'Completed', shortLabel: 'Completed' },
];

const STATUS_TONE: Record<OrderStatus, string> = {
  'Awaiting Shipping Fee': styles.toneAmber,
  'Pending Payment': styles.toneRose,
  Queued: styles.toneIndigo,
  'In Production': styles.tonePurple,
  Ready: styles.toneTeal,
  Shipped: styles.toneBlue,
  Completed: styles.toneGreen,
  Cancelled: styles.toneRed,
};

const CUSTOMER_COPY: Record<
  OrderStatus,
  { headline: string; description: string }
> = {
  'Awaiting Shipping Fee': {
    headline: 'Waiting for your shipping quote',
    description:
      'We are checking the courier fee for your address—no payment needed yet.',
  },
  'Pending Payment': {
    headline: 'Send your payment & upload receipt',
    description:
      'Scan a QR code below, transfer the exact total, and submit your reference + receipt.',
  },
  Queued: {
    headline: 'Payment verified — lined up for printing',
    description:
      'Your payment is confirmed and your batch is in the print queue.',
  },
  'In Production': {
    headline: 'Your custom merch is being made',
    description:
      'Printing, cutting, or heat-pressing your order fresh in the studio.',
  },
  Ready: {
    headline: 'Packed and ready for courier pickup',
    description: 'Your items are packed securely and scheduled for dispatch.',
  },
  Shipped: {
    headline: 'On the way to your doorstep',
    description:
      'Your parcel is with the courier. Click "Order Received" once it arrives.',
  },
  Completed: {
    headline: 'Order delivered & completed',
    description: 'Thank you for supporting PrintedByMicah!',
  },
  Cancelled: {
    headline: 'Order cancelled',
    description: 'This order was cancelled and no payment is needed.',
  },
};

const ADMIN_COPY: Record<OrderStatus, { headline: string; description: string }> =
  {
    'Awaiting Shipping Fee': {
      headline: 'Needs shipping quote',
      description:
        'Check the delivery address on the right and send the courier fee in Step 2.',
    },
    'Pending Payment': {
      headline: 'Waiting for customer payment',
      description:
        'Customer has 24h to transfer & upload their receipt. Verify submitted references in Step 3.',
    },
    Queued: {
      headline: 'Payment verified — ready to print',
      description: 'Click Start Production in Step 4 when you begin this batch.',
    },
    'In Production': {
      headline: 'Currently in production',
      description: 'Click Finish Packing in Step 4 once all items are packed.',
    },
    Ready: {
      headline: 'Packed & waiting for dispatch',
      description:
        'Enter tracking code or link in Step 4 to mark this order Shipped.',
    },
    Shipped: {
      headline: 'Dispatched with courier',
      description:
        'Waiting for delivery confirmation (you or the customer can mark Completed).',
    },
    Completed: {
      headline: 'Order completed',
      description:
        'Delivery confirmed. You can revert to Shipped in Step 4 if needed.',
    },
    Cancelled: {
      headline: 'Order cancelled',
      description: 'Order cancelled and reserved blank stock has been restored.',
    },
  };

const PAYMENT_TONE: Record<PaymentStatus, string> = {
  Pending: styles.toneAmber,
  Paid: styles.toneGreen,
  Failed: styles.toneRed,
  Refunded: styles.toneIndigo,
};

export function StatusFilterPill({
  label,
  count,
  active,
  status,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  status?: OrderStatus;
  onClick: () => void;
}) {
  const activeTone = status ? STATUS_TONE[status] : styles.toneSlateActive;

  return (
    <button
      type="button"
      onClick={onClick}
      className={joinClasses(styles.filterPill, active && activeTone)}
    >
      {status ? (
        <span
          className={joinClasses(styles.statusDot, !active && STATUS_TONE[status])}
          style={
            !active
              ? {
                  backgroundColor: 'transparent',
                  border: 'none',
                  padding: 0,
                  width: 8,
                  height: 8,
                }
              : undefined
          }
          aria-hidden="true"
        >
          {!active ? (
            <span
              className={STATUS_TONE[status]}
              style={{
                display: 'block',
                width: 8,
                height: 8,
                borderRadius: 9999,
                borderWidth: 1.5,
                borderStyle: 'solid',
              }}
            />
          ) : null}
        </span>
      ) : null}
      <span>{label}</span>
      <span
        className={joinClasses(
          styles.filterCount,
          active && status && styles.filterCountActive
        )}
        style={
          active && !status
            ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#ffffff' }
            : undefined
        }
      >
        {count}
      </span>
    </button>
  );
}

export function OrderStatusChip({
  status,
  small = false,
}: {
  status: OrderStatus;
  small?: boolean;
}) {
  return (
    <span
      className={joinClasses(
        styles.statusChip,
        small && styles.statusChipSm,
        STATUS_TONE[status]
      )}
    >
      <span className={styles.statusDot} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function PaymentStatusChip({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={joinClasses(
        styles.statusChip,
        styles.statusChipSm,
        PAYMENT_TONE[status]
      )}
    >
      {status}
    </span>
  );
}

export function OrderStatusTimeline({
  status,
  audience = 'customer',
}: {
  status: OrderStatus;
  audience?: 'customer' | 'admin';
}) {
  const currentStepIdx = ORDER_STEPS.findIndex((s) => s.status === status);
  const copy = audience === 'admin' ? ADMIN_COPY[status] : CUSTOMER_COPY[status];
  const toneClass = STATUS_TONE[status];
  const isCancelled = status === 'Cancelled';
  const isCompleted = status === 'Completed';
  const isRoseHighlight = status === 'Pending Payment';

  if (isCancelled) {
    return (
      <div
        className={joinClasses(styles.statusBanner, toneClass)}
        style={{ alignItems: 'center' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <XCircle size={20} style={{ flexShrink: 0 }} />
          <div>
            <p className={styles.statusBannerTitle}>{copy.headline}</p>
            <p className={styles.statusBannerSub}>{copy.description}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.statusPanel}>
      <div className={joinClasses(styles.statusBanner, toneClass)}>
        <div>
          <p className={styles.statusBannerTitle}>{copy.headline}</p>
          <p className={styles.statusBannerSub}>{copy.description}</p>
        </div>
        {currentStepIdx >= 0 ? (
          <span className={styles.stepCounter}>
            Step {currentStepIdx + 1} of {ORDER_STEPS.length}
          </span>
        ) : null}
      </div>

      <ol className={styles.timeline}>
        {ORDER_STEPS.map((step, idx) => {
          const completed =
            currentStepIdx >= 0 &&
            (isCompleted ? idx <= currentStepIdx : idx < currentStepIdx);
          const current = !isCompleted && idx === currentStepIdx;
          const trackDone = currentStepIdx >= 0 && idx < currentStepIdx;

          return (
            <li key={step.status} className={styles.timelineStep}>
              <span
                aria-hidden="true"
                className={joinClasses(
                  styles.timelineTrackVert,
                  trackDone && styles.timelineTrackDone
                )}
              />
              <span
                aria-hidden="true"
                className={joinClasses(
                  styles.timelineTrackHoriz,
                  trackDone && styles.timelineTrackDone
                )}
              />

              <span
                className={joinClasses(
                  styles.timelineNode,
                  completed && styles.nodeDone,
                  current &&
                    (isRoseHighlight
                      ? styles.nodeCurrentRose
                      : styles.nodeCurrent)
                )}
              >
                {completed ? <Check size={16} strokeWidth={2.75} /> : idx + 1}
              </span>

              <span
                className={joinClasses(
                  styles.timelineLabel,
                  completed && styles.labelDone,
                  current && styles.labelCurrent
                )}
              >
                {step.shortLabel}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
