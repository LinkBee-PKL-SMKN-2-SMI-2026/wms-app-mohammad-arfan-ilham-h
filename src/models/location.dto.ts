import { z } from 'zod';
import {
  CreateLocationSchema,
  GetAllLocationSchema,
  GetLocationByIdSchema,
  UpdateLocationSchema,
  DeleteLocationSchema,
} from '../validations/location.validation';

export type CreateLocationRequest = z.infer<typeof CreateLocationSchema>['body'];
export type GetAllLocationRequest = z.infer<typeof GetAllLocationSchema>['query'];
export type GetLocationByIdRequest = z.infer<typeof GetLocationByIdSchema>['params'];
export type UpdateLocationRequest = {
  params: z.infer<typeof UpdateLocationSchema>['params'];
  body: z.infer<typeof UpdateLocationSchema>['body'];
};
export type DeleteLocationRequest = z.infer<typeof DeleteLocationSchema>['params'];
