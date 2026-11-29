import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice } from '../api/client.js';
import { useCart } from '../context/CartContext.jsx';
import Loader from '../components/Loader.jsx';
import Message from '../components/Message.jsx';

export default function Cart() {
  const { items, loading, subtotal, updateQuantity, removeItem } = useCart();
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();

  const run = async (id, fn) => {
    setBusyId(id);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !items.length) return <Loader />;

  if (!items.length) {
    return (
      <div className="empty">
        <h1>Your cart is empty</h1>
        <Link to="/" className="btn btn-primary">Start shopping</Link>
      </div>
    );
  }

  return (
    <>
      <h1>Shopping cart</h1>
      <Message type="error">{error}</Message>
      <div className="cart-layout">
        <ul className="cart-list">
          {items.map(({ product, quantity }) => (
            <li key={product._id} className="card cart-item">
              <img src={product.image} alt={product.name} />
              <div className="cart-item-info">
                <Link to={`/product/${product._id}`}><strong>{product.name}</strong></Link>
                <span className="muted">{formatPrice(product.price)} each</span>
              </div>
              <select
                value={quantity}
                disabled={busyId === product._id}
                onChange={(e) => run(product._id, () => updateQuantity(product._id, Number(e.target.value)))}
                aria-label={`Quantity for ${product.name}`}
              >
                {Array.from({ length: Math.max(quantity, Math.min(product.stock, 10)) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <strong className="line-total">{formatPrice(product.price * quantity)}</strong>
              <button
                className="btn btn-ghost btn-danger"
                disabled={busyId === product._id}
                onClick={() => run(product._id, () => removeItem(product._id))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <aside className="card summary">
          <h2>Summary</h2>
          <div className="row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
          <div className="row muted">
            <span>Shipping</span>
            <span>{subtotal >= 100 ? 'Free' : formatPrice(10)}</span>
          </div>
          <div className="row total">
            <span>Total</span>
            <span>{formatPrice(subtotal + (subtotal >= 100 ? 0 : 10))}</span>
          </div>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/checkout')}>
            Proceed to checkout
          </button>
        </aside>
      </div>
    </>
  );
}
