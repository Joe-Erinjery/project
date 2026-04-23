import type { Role } from '@prisma/client';

export {};

declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
      user?: {
        id: string;
        email: string;
        tenantId: string;
        role: Role;
      };
    }
  }
}
