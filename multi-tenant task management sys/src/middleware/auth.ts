import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../lib/security';

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.header('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = verifyToken(token);
    req.user = {
      id: payload.id,
      email: payload.email,
      tenantId: payload.tenantId,
      role: payload.role,
    };
    if (!req.user.tenantId) {
      return res.status(401).json({ error: 'Token missing tenant context' });
    }
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
