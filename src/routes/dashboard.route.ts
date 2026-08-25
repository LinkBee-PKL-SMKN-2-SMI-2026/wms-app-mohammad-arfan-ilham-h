import { Router } from 'express';
import { validate } from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/authenticate.middleware';
import {
  GetDashboardStatsSchema,
  GetRecentMovementsSchema,
} from '../validations/dashboard.validation';
import { getDashboardStats, getRecentMovements } from '../controllers/dashboard.controller';

const router = Router();

router.get('/stats', authenticate, validate(GetDashboardStatsSchema), getDashboardStats);
router.get(
  '/recent-movements',
  authenticate,
  validate(GetRecentMovementsSchema),
  getRecentMovements,
);

router.all('/*path', (req, res) => {
  res.status(405).json({ success: false, message: 'Method Not Allowed' });
});

export default router;
