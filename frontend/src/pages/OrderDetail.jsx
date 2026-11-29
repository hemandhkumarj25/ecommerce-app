import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, formatDate, formatPrice } from '../api/client.js';
import Loader from '../components/Loader.jsx';
import Message from '../components/Message.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import OrderTimeline from '../components/OrderTimeline.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const isAdmin = Boolean(user?.isAdmin);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    api(`/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setError(e.message));
  }, [id]);

  const changeStatus = async (status) => {
    if (status === 'cancelled' && !window.confirm('Cancel this order? Stock will be returned to inventory.')) return;
    setUpdateError('');
    setUpdating(true);
    try {
      const { order: updated } = await api(`/orders/${order._id}/status`, { method: 'PUT', body: { status } });
      setOrder(updated);
    } catch (e) {
      setUpdateError(e.message);
    } finally {
      setUpdating(false);
    }
  };

  if (error) return <Message type="error">{error}</Message>;
  if (!order) return <Loader />;

  const a = order.shippingAddress;

  return (
    <>
      <Link to={isAdmin ? '/admin' : '/orders'} className="back-link">← {isAdmin ? 'Admin dashboard' : 'All orders'}</Link>
      {location.state?.justPlaced && <Message type="success">Thank you! Your order has been placed.</Message>}
      <div className="order-head">
        <h1>Order #{order._id.slice(-6).toUpperCase()}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="muted">
        Placed on {formatDate(order.createdAt)}
        {isAdmin && order.user && <> by {order.user.name} ({order.user.email})</>}
      </p>

      <section className="card timeline-card">
        <div className="timeline-head">
          <h2>Order status</h2>
          {isAdmin && (
            <label>
              Update
              <select
                value={order.status}
                disabled={updating || order.status === 'cancelled'}
                onChange={(e) => changeStatus(e.target.value)}
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          )}
        </div>
        <Message type="error">{updateError}</Message>
        <OrderTimeline order={order} showActor={isAdmin} />
      </section>

      <div className="cart-layout">
        <div className="card">
          <h2>Items</h2>
          <ul className="order-items">
            {order.items.map((i) => (
              <li key={i.product}>
                <img src={i.image} alt={i.name} />
                <span>{i.name}</span>
                <span className="muted">{i.quantity} × {formatPrice(i.price)}</span>
                <strong>{formatPrice(i.quantity * i.price)}</strong>
              </li>
            ))}
          </ul>
          <h2>Shipping to</h2>
          <p>
            {a.fullName}<br />{a.address}<br />{a.city}, {a.postalCode}<br />{a.country}
          </p>
        </div>
        <aside className="card summary">
          <h2>Payment</h2>
          <div className="row"><span>Items</span><span>{formatPrice(order.itemsPrice)}</span></div>
          <div className="row"><span>Shipping</span><span>{order.shippingPrice ? formatPrice(order.shippingPrice) : 'Free'}</span></div>
          <div className="row total"><span>Total</span><span>{formatPrice(order.totalPrice)}</span></div>
          <p className="muted">
            {order.isPaid ? `Paid on ${formatDate(order.paidAt)} (${order.paymentMethod})` : 'Not paid'}
          </p>
        </aside>
      </div>
    </>
  );
}
