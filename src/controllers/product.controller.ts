import { PrismaClient, Prisma } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/AppError';
import type { AuthRequest } from '../models/auth.model';
import type { Response } from 'express';
import type {
  CreateProductRequest,
  GetAllProductRequest,
  GetProductByIdRequest,
  UpdateProductRequest,
} from '../models/product.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createProduct = catchAsync(async (req: AuthRequest, res: Response) => {
  const { name, sku, description, stock, minimumStock, categoryId, locationId } =
    req.body as CreateProductRequest;

  const existingProduct = await prisma.products.findUnique({
    where: { sku },
  });
  if (existingProduct) {
    throw new AppError('SKU sudah digunakan', 400);
  }

  const category = await prisma.categories.findUnique({ where: { id: categoryId } });
  if (!category) {
    throw new AppError('Category tidak ditemukan', 404);
  }

  const location = await prisma.locations.findUnique({ where: { id: locationId } });
  if (!location) {
    throw new AppError('Location tidak ditemukan', 404);
  }

  const product = await prisma.products.create({
    data: { name, sku, description, stock, minimumStock, categoryId, locationId },
  });

  res.status(201).json({
    success: true,
    message: 'Produk berhasil dibuat',
    data: product,
  });
});

export const getAllProducts = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, search, sort, categoryId, locationId } =
    req.query as unknown as GetAllProductRequest;

  const skip = (page - 1) * limit;
  const take = limit;

  const where: Prisma.ProductsWhereInput = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { sku: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (categoryId) {
    where.categoryId = categoryId;
  }
  if (locationId) {
    where.locationId = locationId;
  }

  const [products, total] = await Promise.all([
    prisma.products.findMany({
      where,
      skip,
      take,
      orderBy: { name: sort },
      include: {
        category: { select: { id: true, name: true } },
        location: { select: { id: true, name: true } },
      },
    }),
    prisma.products.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Daftar produk berhasil diambil',
    data: products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getProductById = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetProductByIdRequest;

  const product = await prisma.products.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true } },
      location: { select: { id: true, name: true } },
    },
  });

  if (!product) {
    throw new AppError('Produk tidak ditemukan', 404);
  }

  res.json({
    success: true,
    message: 'Detail produk berhasil diambil',
    data: product,
  });
});

export const updateProduct = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetProductByIdRequest;
  const { name, sku, description, minimumStock, categoryId, locationId, isActive } =
    req.body as UpdateProductRequest['body'];

  if (sku) {
    const existingProduct = await prisma.products.findUnique({ where: { sku } });
    if (existingProduct && existingProduct.id !== id) {
      throw new AppError('SKU sudah digunakan', 400);
    }
  }

  if (categoryId) {
    const category = await prisma.categories.findUnique({ where: { id: categoryId } });
    if (!category) {
      throw new AppError('Category tidak ditemukan', 404);
    }
  }

  if (locationId) {
    const location = await prisma.locations.findUnique({ where: { id: locationId } });
    if (!location) {
      throw new AppError('Location tidak ditemukan', 404);
    }
  }

  const updatedProduct = await prisma.products.update({
    where: { id },
    data: { name, sku, description, minimumStock, categoryId, locationId, isActive },
  });

  res.json({
    success: true,
    message: 'Produk berhasil diperbarui',
    data: updatedProduct,
  });
});

export const deleteProduct = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetProductByIdRequest;

  const movementCount = await prisma.stock_Movements.count({
    where: { productId: id },
  });

  if (movementCount > 0) {
    throw new AppError(
      'Produk tidak bisa dihapus karena sudah memiliki riwayat pergerakan stok',
      400,
    );
  }

  await prisma.products.delete({
    where: { id },
  });

  res.json({
    success: true,
    message: 'Produk berhasil dihapus',
    data: null,
  });
});

export const getProductStock = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetProductByIdRequest;

  const product = await prisma.products.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      sku: true,
      stock: true,
      minimumStock: true,
    },
  });

  if (!product) {
    throw new AppError('Produk tidak ditemukan', 404);
  }

  let status: 'safe' | 'low' | 'out' = 'safe';
  if (product.stock === 0) {
    status = 'out';
  } else if (product.stock < product.minimumStock) {
    status = 'low';
  }

  res.json({
    success: true,
    message: 'Info stok produk berhasil diambil',
    data: {
      ...product,
      status,
    },
  });
});
