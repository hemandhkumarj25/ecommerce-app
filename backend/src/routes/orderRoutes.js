import { Router } from 'express';
import {
  createOrder,
  myOrders,
  getOrder,
  allOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { protect, admin } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.post('/', createOrder);
router.get('/mine', myOrders);
router.get('/', admin, allOrders);
router.get('/:id', getOrder);
router.put('/:id/status', admin, updateOrderStatus);

export default router;
