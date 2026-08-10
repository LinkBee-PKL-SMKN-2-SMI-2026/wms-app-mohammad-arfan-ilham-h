import { z } from 'zod';
import { GetSummarySchema, GetLowStockSchema } from '../validations/reporting.validation';

export type GetSummaryRequest = z.infer<typeof GetSummarySchema>['query'];
export type GetLowStockRequest = z.infer<typeof GetLowStockSchema>['query'];

export interface SummaryResponse {
  totalProducts: number;
  totalCategories: number;
  totalLocations: number;
  totalStockInboundToday: number;
  totalStockOutboundToday: number;
  totalUsers: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  stock: number;
  minimumStock: number;
  categoryName: string;
  locationName: string;
}
