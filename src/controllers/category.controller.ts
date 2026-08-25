import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/AppError';
import type { AuthRequest } from '../models/auth.model';
import type { Response } from 'express';
import type {
  CreateCategoryRequest,
  GetAllCategoryRequest,
  GetCategoryByIdRequest,
  UpdateCategoryRequest,
} from '../models/category.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createCategory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { name, description } = req.body as CreateCategoryRequest;

  const existingCategory = await prisma.categories.findUnique({
    where: { name },
  });

  if (existingCategory) {
    throw new AppError('Nama kategori sudah digunakan', 400);
  }

  const category = await prisma.categories.create({
    data: { name, description },
  });

  res.status(201).json({
    success: true,
    message: 'Kategori berhasil dibuat',
    data: category,
  });
});

export const getAllCategories = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, search, sort } = req.query as unknown as GetAllCategoryRequest;

  const skip = (page - 1) * limit;
  const take = limit;

  const where = search ? { name: { contains: search, mode: 'insensitive' as const } } : {};

  const [categories, total] = await Promise.all([
    prisma.categories.findMany({
      where,
      skip,
      take,
      orderBy: { name: sort },
    }),
    prisma.categories.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Daftar kategori berhasil diambil',
    data: categories,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getCategoryById = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetCategoryByIdRequest;

  const category = await prisma.categories.findUnique({
    where: { id },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });

  if (!category) {
    throw new AppError('Kategori tidak ditemukan', 404);
  }

  res.json({
    success: true,
    message: 'Detail kategori berhasil diambil',
    data: category,
  });
});

export const updateCategory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetCategoryByIdRequest;
  const { name, description, isActive } = req.body as UpdateCategoryRequest['body'];

  if (name) {
    const existingCategory = await prisma.categories.findUnique({
      where: { name },
    });

    if (existingCategory && existingCategory.id !== id) {
      throw new AppError('Nama kategori sudah digunakan', 400);
    }
  }

  const updatedCategory = await prisma.categories.update({
    where: { id },
    data: { name, description, isActive },
  });

  res.json({
    success: true,
    message: 'Kategori berhasil diperbarui',
    data: updatedCategory,
  });
});

export const deleteCategory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetCategoryByIdRequest;

  const productCount = await prisma.products.count({
    where: { categoryId: id },
  });

  if (productCount > 0) {
    throw new AppError('Kategori tidak bisa dihapus karena masih digunakan oleh produk', 400);
  }

  await prisma.categories.delete({
    where: { id },
  });

  res.json({
    success: true,
    message: 'Kategori berhasil dihapus',
    data: null,
  });
});
