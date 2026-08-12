import { PrismaClient, Prisma } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import type { AuthRequest } from '../models/auth.model';
import type { Response } from 'express';
import type { GetActivityLogsQuery } from '../models/activity-log.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const getActivityLogs = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, userId, action, entity, startDate, endDate } =
    req.query as unknown as GetActivityLogsQuery;

  const skip = (page - 1) * limit;
  const take = limit;

  const where: Prisma.Activity_LogsWhereInput = {};
  if (userId) {
    where.userId = userId;
  }
  if (action) {
    where.action = action;
  }
  if (entity) {
    where.entity = entity;
  }
  if (startDate || endDate) {
    where.createdAt = {
      ...(startDate && { gte: new Date(startDate) }),
      ...(endDate && { lte: new Date(endDate) }),
    };
  }

  const [logs, total] = await Promise.all([
    prisma.activity_Logs.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.activity_Logs.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Daftar log aktivitas berhasil diambil',
    data: logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
