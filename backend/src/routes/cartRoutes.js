import { Router } from 'express';
import { getCart, addItem, updateItem, removeItem, clearCart } from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', getCart);
router.post('/', addItem);
router.delete('/', clearCart);
router.put('/:productId', updateItem);
router.delete('/:productId', removeItem);

export default router;
