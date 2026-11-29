import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, formatPrice } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import Message from '../components/Message.jsx';

const FIELDS = [
  ['fullName', 'Full name', 'name'],
  ['address', 'Street address', 'street-address'],
  ['city', 'City', 'address-level2'],
  ['postalCode', 'Postal code', 'postal-code'],
  ['country', 'Country', 'country-name'],
];

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, clearLocal, refresh } = useCart();
  const navigate = useNavigate();

  const [address, setAddress] = useState({ fullName: user?.name || '', address: '', city: '', postalCode: '', country: '' });
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);

  if (!items.length && !placing) return <Navigate to="/cart" replace />;

  const shipping = subtotal >= 100 ? 0 : 10;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPlacing(true);
    try {
      const { order } = await api('/orders', { method: 'POST', body: { shippingAddress: address } });
      clearLocal();
      navigate(`/orders/${order._id}`, { replace: true, state: { justPlaced: true } });
    } catch (err) {
      setError(err.message);
      setPlacing(false);
      refresh().catch(() => {});
    }
  };

  return (
    <>
      <h1>Checkout</h1>
      <div className="cart-layout">
        <form id="checkout-form" className="card form" onSubmit={handleSubmit}>
          <h2>Shipping address</h2>
          {FIELDS.map(([key, label, ac]) => (
            <label key={key}>
              {label}
              <input
                required
                autoComplete={ac}
                value={address[key]}
                onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
              />
            </label>
          ))}
          <p className="muted">Payment is simulated for this demo — no card required.</p>
        </form>

        <aside className="card summary">
          <h2>Order summary</h2>
          {items.map(({ product, quantity }) => (
            <div key={product._id} className="row">
              <span>{product.name} × {quantity}</span>
              <span>{formatPrice(product.price * quantity)}</span>
            </div>
          ))}
          <hr />
          <div className="row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
          <div className="row"><span>Shipping</span><span>{shipping ? formatPrice(shipping) : 'Free'}</span></div>
          <div className="row total"><span>Total</span><span>{formatPrice(subtotal + shipping)}</span></div>
          <Message type="error">{error}</Message>
          <button className="btn btn-primary btn-block" form="checkout-form" disabled={placing}>
            {placing ? 'Placing order…' : 'Place order'}
          </button>
        </aside>
      </div>
    </>
  );
}
