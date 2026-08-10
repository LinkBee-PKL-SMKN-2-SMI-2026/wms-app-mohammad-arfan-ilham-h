import z from 'zod';

// Skema buat bikin kategori baru
export const CreateCategorySchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Nama minimal 3 karakter'),
    description: z.string().optional(), // description boleh gak diisi
  }),
});

// Skema buat ambil semua kategori (pakai pagination & search)
export const GetAllCategorySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().optional(),
    sort: z.enum(['asc', 'desc']).default('asc'),
  }),
});

// Skema buat ambil 1 kategori by ID
export const GetCategoryByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID harus UUID valid'),
  }),
});

// Skema buat update kategori
export const UpdateCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid('ID harus UUID valid'),
  }),
  body: z.object({
    name: z.string().min(3, 'Nama minimal 3 karakter').optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

// Skema buat hapus kategori
export const DeleteCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid('ID harus UUID valid'),
  }),
});
