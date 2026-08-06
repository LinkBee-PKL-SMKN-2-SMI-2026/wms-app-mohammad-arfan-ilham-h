import { Router } from 'express';
import { validate } from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/authenticate.middleware';
import { authorize } from '../middlewares/authorize.middleware';
import {
  CreateCategorySchema,
  GetAllCategorySchema,
  GetCategoryByIdSchema,
  UpdateCategorySchema,
  DeleteCategorySchema,
} from '../validations/category.validation';
import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller';

const router = Router();

// Create (Admin only)
router.post('/', authenticate, authorize('ADMIN'), validate(CreateCategorySchema), createCategory);

// Read All (All logged in users)
router.get('/', authenticate, validate(GetAllCategorySchema), getAllCategories);

// Read By ID (All logged in users)
router.get('/:id', authenticate, validate(GetCategoryByIdSchema), getCategoryById);

// Update (Admin only)
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(UpdateCategorySchema),
  updateCategory,
);

// Delete (Admin only)
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(DeleteCategorySchema),
  deleteCategory,
);

router.all('/*path', (req, res) => {
  res.status(405).json({ success: false, message: 'Method Not Allowed' });
});

export default router;
