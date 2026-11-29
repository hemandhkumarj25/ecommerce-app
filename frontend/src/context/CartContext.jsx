import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const data = await api('/cart');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh().catch(() => setItems([]));
  }, [refresh]);

  const apply = (data) => setItems(data.items);

  const addToCart = useCallback(
    (productId, quantity = 1) => api('/cart', { method: 'POST', body: { productId, quantity } }).then(apply),
    []
  );
  const updateQuantity = useCallback(
    (productId, quantity) => api(`/cart/${productId}`, { method: 'PUT', body: { quantity } }).then(apply),
    []
  );
  const removeItem = useCallback((productId) => api(`/cart/${productId}`, { method: 'DELETE' }).then(apply), []);
  const clearLocal = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.quantity * i.product.price, 0);
    return { items, loading, count, subtotal, refresh, addToCart, updateQuantity, removeItem, clearLocal };
  }, [items, loading, refresh, addToCart, updateQuantity, removeItem, clearLocal]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
