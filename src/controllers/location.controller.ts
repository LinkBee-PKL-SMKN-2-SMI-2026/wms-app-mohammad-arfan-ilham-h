import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { catchAsync } from '../utils/catchAsync';
import { AppError } from '../utils/AppError';
import type { AuthRequest } from '../models/auth.model';
import type { Response } from 'express';
import type {
  CreateLocationRequest,
  GetAllLocationRequest,
  GetLocationByIdRequest,
  UpdateLocationRequest,
} from '../models/location.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createLocation = catchAsync(async (req: AuthRequest, res: Response) => {
  const { name, code } = req.body as CreateLocationRequest;

  const existingLocation = await prisma.locations.findFirst({
    where: { OR: [{ name }, { code }] },
  });

  if (existingLocation) {
    throw new AppError('Nama atau kode lokasi sudah digunakan', 400);
  }

  const location = await prisma.locations.create({
    data: { name, code },
  });

  res.status(201).json({
    success: true,
    message: 'Lokasi berhasil dibuat',
    data: location,
  });
});

export const getAllLocations = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, search, sort } = req.query as unknown as GetAllLocationRequest;

  const skip = (page - 1) * limit;
  const take = limit;

  const where = search ? { name: { contains: search, mode: 'insensitive' as const } } : {};

  const [locations, total] = await Promise.all([
    prisma.locations.findMany({
      where,
      skip,
      take,
      orderBy: { name: sort },
    }),
    prisma.locations.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Daftar lokasi berhasil diambil',
    data: locations,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getLocationById = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetLocationByIdRequest;

  const location = await prisma.locations.findUnique({
    where: { id },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });

  if (!location) {
    throw new AppError('Lokasi tidak ditemukan', 404);
  }

  res.json({
    success: true,
    message: 'Detail lokasi berhasil diambil',
    data: location,
  });
});

export const updateLocation = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetLocationByIdRequest;
  const { name, code, isActive } = req.body as UpdateLocationRequest['body'];

  if (name || code) {
    const existingLocation = await prisma.locations.findFirst({
      where: {
        AND: [{ OR: [{ name }, { code }] }, { NOT: { id } }],
      },
    });

    if (existingLocation) {
      throw new AppError('Nama atau kode lokasi sudah digunakan', 400);
    }
  }

  const updatedLocation = await prisma.locations.update({
    where: { id },
    data: { name, code, isActive },
  });

  res.json({
    success: true,
    message: 'Lokasi berhasil diperbarui',
    data: updatedLocation,
  });
});

export const deleteLocation = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as GetLocationByIdRequest;

  const productCount = await prisma.products.count({
    where: { locationId: id },
  });

  if (productCount > 0) {
    throw new AppError('Lokasi tidak bisa dihapus karena masih digunakan oleh produk', 400);
  }

  await prisma.locations.delete({
    where: { id },
  });

  res.json({
    success: true,
    message: 'Lokasi berhasil dihapus',
    data: null,
  });
});
