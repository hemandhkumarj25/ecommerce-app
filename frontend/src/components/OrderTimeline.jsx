import { formatDateTime } from '../api/client.js';

const FLOW = ['pending', 'processing', 'shipped', 'delivered'];

const LABELS = {
  pending: 'Order placed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const HINTS = {
  pending: 'We have received your order.',
  processing: 'Your order is being prepared.',
  shipped: 'Your order is on its way.',
  delivered: 'Your order has been delivered.',
  cancelled: 'This order was cancelled.',
};

// Orders created before status history existed only have createdAt/updatedAt.
function getHistory(order) {
  if (order.statusHistory?.length) return order.statusHistory;
  const legacy = [{ status: 'pending', at: order.createdAt }];
  if (order.status !== 'pending') legacy.push({ status: order.status, at: order.updatedAt });
  return legacy;
}

export default function OrderTimeline({ order, showActor = false }) {
  const history = getHistory(order);
  const lastEvent = (status) => [...history].reverse().find((e) => e.status === status);
  const cancelled = order.status === 'cancelled';

  // How far along the normal flow the order got.
  let reached = FLOW.indexOf(order.status);
  if (cancelled) {
    const beforeCancel = [...history].reverse().find((e) => e.status !== 'cancelled');
    reached = Math.max(0, FLOW.indexOf(beforeCancel?.status ?? 'pending'));
  }

  let steps = FLOW.map((status, i) => ({
    status,
    state: i < reached || (i === reached && cancelled) ? 'done' : i === reached ? 'current' : 'upcoming',
    event: i <= reached ? lastEvent(status) : null,
  }));
  if (cancelled) {
    steps = [...steps.slice(0, reached + 1), { status: 'cancelled', state: 'cancelled', event: lastEvent('cancelled') }];
  }

  return (
    <ol className="timeline">
      {steps.map(({ status, state, event }) => (
        <li key={status} className={`tl-step tl-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
          <span className="tl-dot" aria-hidden="true" />
          <div className="tl-body">
            <strong>{LABELS[status]}</strong>
            <span className="muted small">
              {event?.at ? formatDateTime(event.at) : state === 'upcoming' ? 'Waiting' : ''}
              {showActor && event?.by?.name ? ` · by ${event.by.name}` : ''}
            </span>
            {(state === 'current' || state === 'cancelled') && <span className="small">{HINTS[status]}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}
