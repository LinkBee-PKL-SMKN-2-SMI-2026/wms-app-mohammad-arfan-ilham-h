import { PrismaClient, Prisma } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';
import type { AuthRequest } from '../models/auth.model';
import type { Response } from 'express';
import type {
  CreateInboundRequest,
  CreateOutboundRequest,
  GetMovementHistoryRequest,
} from '../models/stock-movement.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createInbound = catchAsync(async (req: AuthRequest, res: Response) => {
  const { productId, quantity, notes } = req.body as CreateInboundRequest;
  const userId = req.user?.userId as string;

  const result = await prisma.$transaction(async (tx) => {
    const updatedProduct = await tx.products.update({
      where: { id: productId },
      data: { stock: { increment: quantity } },
    });

    const movement = await tx.stock_Movements.create({
      data: {
        type: 'INBOUND',
        quantity,
        notes,
        userId,
        productId,
      },
    });

    return { movement, updatedProduct };
  });

  logger.info(
    { event: 'INBOUND_SUCCESS', productId, quantity },
    `Stok masuk: ${quantity} untuk produk ${productId}`,
  );

  res.status(201).json({
    success: true,
    message: 'Barang masuk (Inbound) berhasil dicatat',
    data: result,
  });
});

export const createOutbound = catchAsync(async (req: AuthRequest, res: Response) => {
  const { productId, quantity, notes } = req.body as CreateOutboundRequest;
  const userId = req.user?.userId as string;

  const product = await prisma.products.findUnique({ where: { id: productId } });

  if (!product) {
    throw new AppError('Produk tidak ditemukan', 404);
  }

  if (product.stock < quantity) {
    throw new AppError('Stok tidak mencukupi', 400);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedProduct = await tx.products.update({
      where: { id: productId },
      data: { stock: { decrement: quantity } },
    });

    const movement = await tx.stock_Movements.create({
      data: {
        type: 'OUTBOUND',
        quantity,
        notes,
        userId,
        productId,
      },
    });

    return { movement, updatedProduct };
  });

  logger.info(
    { event: 'OUTBOUND_SUCCESS', productId, quantity },
    `Stok keluar: ${quantity} untuk produk ${productId}`,
  );

  res.status(201).json({
    success: true,
    message: 'Barang keluar (Outbound) berhasil dicatat',
    data: result,
  });
});

export const getMovementHistory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, productId, type, startDate, endDate } =
    req.query as unknown as GetMovementHistoryRequest;

  const skip = (page - 1) * limit;
  const take = limit;

  const where: Prisma.Stock_MovementsWhereInput = {};
  if (productId) {
    where.productId = productId;
  }
  if (type) {
    where.type = type;
  }
  if (startDate || endDate) {
    where.createdAt = {
      ...(startDate && { gte: new Date(startDate) }),
      ...(endDate && { lte: new Date(endDate) }),
    };
  }

  const [movements, total] = await Promise.all([
    prisma.stock_Movements.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        user: { select: { id: true, name: true } },
      },
    }),
    prisma.stock_Movements.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Riwayat pergerakan stok berhasil diambil',
    data: movements,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
