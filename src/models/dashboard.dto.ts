import { z } from 'zod';
import {
  GetDashboardStatsSchema,
  GetRecentMovementsSchema,
} from '../validations/dashboard.validation';

export type GetDashboardStatsRequest = z.infer<typeof GetDashboardStatsSchema>['query'];
export type GetRecentMovementsRequest = z.infer<typeof GetRecentMovementsSchema>['query'];
