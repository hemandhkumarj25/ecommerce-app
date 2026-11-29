import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate, formatPrice } from '../api/client.js';
import Loader from '../components/Loader.jsx';
import Message from '../components/Message.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders/mine').then((d) => setOrders(d.orders)).catch((e) => setError(e.message));
  }, []);

  if (error) return <Message type="error">{error}</Message>;
  if (!orders) return <Loader />;

  return (
    <>
      <h1>My orders</h1>
      {orders.length === 0 ? (
        <Message>
          You haven't placed any orders yet. <Link to="/">Browse products →</Link>
        </Message>
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="mono">#{o._id.slice(-6).toUpperCase()}</td>
                  <td>{formatDate(o.createdAt)}</td>
                  <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                  <td>{formatPrice(o.totalPrice)}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td><Link to={`/orders/${o._id}`}>Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
