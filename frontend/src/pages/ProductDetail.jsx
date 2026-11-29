import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatPrice } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import Loader from '../components/Loader.jsx';
import Message from '../components/Message.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setLoading(true);
    api(`/products/${id}`)
      .then((d) => setProduct(d.product))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAdd = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/product/${id}` } });
      return;
    }
    setAdding(true);
    setError('');
    setNotice('');
    try {
      await addToCart(product._id, qty);
      setNotice(`Added ${qty} × ${product.name} to your cart.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <Loader />;
  if (!product) return <Message type="error">{error || 'Product not found'}</Message>;

  const inStock = product.stock > 0;

  return (
    <>
      <Link to="/" className="back-link">← Back to products</Link>
      <div className="detail">
        <img className="detail-img" src={product.image} alt={product.name} />
        <div className="detail-info">
          <span className="product-cat">{product.category}</span>
          <h1>{product.name}</h1>
          <p className="price price-lg">{formatPrice(product.price)}</p>
          <p>{product.description}</p>
          <p className={inStock ? 'stock-in' : 'stock-out'}>
            {inStock ? `${product.stock} in stock` : 'Out of stock'}
          </p>

          {inStock && (
            <div className="add-row">
              <label>
                Qty{' '}
                <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>
                  {Array.from({ length: Math.min(product.stock, 10) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <button className="btn btn-primary" onClick={handleAdd} disabled={adding}>
                {adding ? 'Adding…' : 'Add to cart'}
              </button>
            </div>
          )}
          <Message type="error">{error}</Message>
          {notice && (
            <Message type="success">
              {notice} <Link to="/cart">View cart →</Link>
            </Message>
          )}
        </div>
      </div>
    </>
  );
}
