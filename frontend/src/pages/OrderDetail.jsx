import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, formatDate, formatPrice } from '../api/client.js';
import Loader from '../components/Loader.jsx';
import Message from '../components/Message.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Message type="error">{error}</Message>;
  if (!order) return <Loader />;

  const a = order.shippingAddress;

  return (
    <>
      <Link to="/orders" className="back-link">← All orders</Link>
      {location.state?.justPlaced && <Message type="success">Thank you! Your order has been placed.</Message>}
      <div className="order-head">
        <h1>Order #{order._id.slice(-6).toUpperCase()}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="muted">Placed on {formatDate(order.createdAt)}</p>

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
