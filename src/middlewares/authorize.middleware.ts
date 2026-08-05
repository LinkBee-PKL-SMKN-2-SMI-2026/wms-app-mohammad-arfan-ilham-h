import type { NextFunction, Response } from 'express';
import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import type { AuthRequest } from '../models/auth.model';
import { AppError } from '../utils/AppError';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

export const authorize = (...roles: string[]) => {
  return async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      return next(new AppError('Unauthorized', 401));
    }

    const user = await prisma.users.findUnique({
      where: {
        id: req.user.userId,
      },
    });

    if (!user) {
      return next(new AppError('User tidak ditemukan', 401));
    }

    if (!roles.includes(user.role)) {
      return next(new AppError('Forbidden', 403));
    }

    next();
  };
};
