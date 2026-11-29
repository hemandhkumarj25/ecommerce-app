import { Link } from 'react-router-dom';
import { formatPrice } from '../api/client.js';

export default function ProductCard({ product }) {
  return (
    <Link to={`/product/${product._id}`} className="card product-card">
      <div className="product-img">
        <img src={product.image} alt={product.name} loading="lazy" />
        {product.stock === 0 && <span className="tag tag-out">Out of stock</span>}
      </div>
      <div className="product-body">
        <span className="product-cat">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="price">{formatPrice(product.price)}</p>
      </div>
    </Link>
  );
}
