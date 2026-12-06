import { Rol } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        rol: Rol;
        pasteleria_id?: number;
      };
    }
  }
}