import type { NextFunction, Response } from 'express';
import type { AuthRequest } from '../models/auth.model';
import { AppError } from '../utils/AppError';
import { verifyAccessToken } from '../utils/jwt';

export const authenticate = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return next(new AppError('Unauthorized', 401));
  }

  const [bearer, token] = authorization.split(' ');

  if (bearer !== 'Bearer' || !token) {
    return next(new AppError('Unauthorized', 401));
  }

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    return next(new AppError('Unauthorized', 401));
  }
};
