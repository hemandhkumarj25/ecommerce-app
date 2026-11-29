import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate, formatPrice } from '../api/client.js';
import Loader from '../components/Loader.jsx';
import Message from '../components/Message.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const EMPTY = { name: '', description: '', price: '', category: '', image: '', stock: '' };

function ProductsTab() {
  const [products, setProducts] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api('/products?limit=50&sort=name').then((d) => setProducts(d.products)).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    const body = { ...form, price: Number(form.price), stock: Number(form.stock) };
    try {
      if (editingId) await api(`/products/${editingId}`, { method: 'PUT', body });
      else await api('/products', { method: 'POST', body });
      setNotice(editingId ? 'Product updated.' : 'Product created.');
      reset();
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (p) => {
    setEditingId(p._id);
    setForm({ name: p.name, description: p.description, price: p.price, category: p.category, image: p.image, stock: p.stock });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await api(`/products/${p._id}`, { method: 'DELETE' });
      if (editingId === p._id) reset();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <form className="card form admin-form" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit product' : 'Add product'}</h2>
        <div className="form-grid">
          <label>Name<input required value={form.name} onChange={set('name')} /></label>
          <label>Category<input required value={form.category} onChange={set('category')} /></label>
          <label>Price ($)<input required type="number" min="0" step="0.01" value={form.price} onChange={set('price')} /></label>
          <label>Stock<input required type="number" min="0" step="1" value={form.stock} onChange={set('stock')} /></label>
          <label className="span-2">Image URL<input type="url" value={form.image} onChange={set('image')} /></label>
          <label className="span-2">Description<textarea rows={3} value={form.description} onChange={set('description')} /></label>
        </div>
        <Message type="error">{error}</Message>
        <Message type="success">{notice}</Message>
        <div className="add-row">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add product'}</button>
          {editingId && <button type="button" className="btn btn-outline" onClick={reset}>Cancel</button>}
        </div>
      </form>

      {!products ? (
        <Loader />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th /></tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id}>
                  <td><Link to={`/product/${p._id}`}>{p.name}</Link></td>
                  <td>{p.category}</td>
                  <td>{formatPrice(p.price)}</td>
                  <td>{p.stock}</td>
                  <td className="actions">
                    <button className="btn btn-ghost" onClick={() => handleEdit(p)}>Edit</button>
                    <button className="btn btn-ghost btn-danger" onClick={() => handleDelete(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders').then((d) => setOrders(d.orders)).catch((e) => setError(e.message));
  }, []);

  const changeStatus = async (order, status) => {
    if (status === 'cancelled' && !window.confirm('Cancel this order? Stock will be returned to inventory.')) return;
    setError('');
    try {
      const { order: updated } = await api(`/orders/${order._id}/status`, { method: 'PUT', body: { status } });
      setOrders((list) => list.map((o) => (o._id === updated._id ? updated : o)));
    } catch (e) {
      setError(e.message);
    }
  };

  if (!orders) return error ? <Message type="error">{error}</Message> : <Loader />;

  return (
    <>
      <Message type="error">{error}</Message>
      {orders.length === 0 ? (
        <Message>No orders yet.</Message>
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Update</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="mono"><Link to={`/orders/${o._id}`}>#{o._id.slice(-6).toUpperCase()}</Link></td>
                  <td>{o.user?.name || 'Deleted user'}<br /><span className="muted small">{o.user?.email}</span></td>
                  <td>{formatDate(o.createdAt)}</td>
                  <td>{formatPrice(o.totalPrice)}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td>
                    <select
                      value={o.status}
                      disabled={o.status === 'cancelled'}
                      onChange={(e) => changeStatus(o, e.target.value)}
                      aria-label="Update status"
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('products');
  return (
    <>
      <h1>Admin dashboard</h1>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'products'} className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>Products</button>
        <button role="tab" aria-selected={tab === 'orders'} className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>Orders</button>
      </div>
      {tab === 'products' ? <ProductsTab /> : <OrdersTab />}
    </>
  );
}
