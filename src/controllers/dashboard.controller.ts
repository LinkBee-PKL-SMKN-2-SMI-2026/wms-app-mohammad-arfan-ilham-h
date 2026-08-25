import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import type { AuthRequest } from '../models/auth.model';
import type { Response } from 'express';
import type { GetDashboardStatsRequest, GetRecentMovementsRequest } from '../models/dashboard.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const getDashboardStats = catchAsync(async (req: AuthRequest, res: Response) => {
  const { period } = req.query as unknown as GetDashboardStatsRequest;

  let dateFilter: Date;
  switch (period) {
    case 'today':
      dateFilter = new Date();
      dateFilter.setHours(0, 0, 0, 0);
      break;
    case 'week':
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 7);
      break;
    case 'month':
      dateFilter = new Date();
      dateFilter.setDate(dateFilter.getDate() - 30);
      break;
  }

  const [overview, topProducts, categoryDistribution] = await Promise.all([
    prisma.products.aggregate({
      _sum: { stock: true },
      _count: true,
    }),
    prisma.stock_Movements.groupBy({
      by: ['productId'],
      where: { createdAt: { gte: dateFilter } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    }),
    prisma.categories.findMany({
      include: {
        _count: { select: { products: true } },
        products: {
          select: { stock: true },
        },
      },
    }),
  ]);

  const lowStockCount = await prisma.products.count({
    where: { stock: { lt: 10 } },
  });

  const outOfStockCount = await prisma.products.count({
    where: { stock: 0 },
  });

  const inboundToday = await prisma.stock_Movements.aggregate({
    where: { type: 'INBOUND', createdAt: { gte: dateFilter } },
    _sum: { quantity: true },
  });

  const outboundToday = await prisma.stock_Movements.aggregate({
    where: { type: 'OUTBOUND', createdAt: { gte: dateFilter } },
    _sum: { quantity: true },
  });

  const topProductIds = topProducts.map((tp) => tp.productId);
  const topProductDetails = await prisma.products.findMany({
    where: { id: { in: topProductIds } },
    select: { id: true, name: true, sku: true },
  });

  const formattedTopProducts = topProducts.map((tp) => {
    const detail = topProductDetails.find((p) => p.id === tp.productId);
    return {
      id: tp.productId,
      name: detail?.name || 'Unknown',
      sku: detail?.sku || 'Unknown',
      totalMovement: tp._sum.quantity || 0,
    };
  });

  const formattedCategoryDistribution = categoryDistribution.map((cat) => ({
    categoryName: cat.name,
    productCount: cat._count.products,
    totalStock: cat.products.reduce((acc, p) => acc + p.stock, 0),
  }));

  res.json({
    success: true,
    message: 'Dashboard stats retrieved successfully',
    data: {
      overview: {
        totalProducts: overview._count,
        totalStock: overview._sum.stock || 0,
        lowStockCount,
        outOfStockCount,
      },
      movements: {
        totalInbound: inboundToday._sum.quantity || 0,
        totalOutbound: outboundToday._sum.quantity || 0,
        netMovement: (inboundToday._sum.quantity || 0) - (outboundToday._sum.quantity || 0),
      },
      topProducts: formattedTopProducts,
      categoryDistribution: formattedCategoryDistribution,
    },
  });
});

export const getRecentMovements = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit } = req.query as unknown as GetRecentMovementsRequest;

  const skip = (page - 1) * limit;
  const take = limit;

  const [movements, total] = await Promise.all([
    prisma.stock_Movements.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        product: { select: { id: true, name: true, sku: true } },
        user: { select: { id: true, name: true } },
      },
    }),
    prisma.stock_Movements.count(),
  ]);

  res.json({
    success: true,
    message: 'Recent movements retrieved successfully',
    data: movements,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
