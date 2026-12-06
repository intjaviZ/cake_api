import { Request, Response, NextFunction } from 'express';
import jwt, { TokenExpiredError } from 'jsonwebtoken';
import { Rol } from '@prisma/client';
import { env } from '../../config/env';
import { AppError } from '../errors/AppError';

interface JwtPayload {
  sub: string;
  rol: Rol;
  pasteleria_id?: number;
  iat: number;
  exp: number;
}

const verifyAndDecodeToken = (
  token: string
): { id: number; rol: Rol; pasteleria_id?: number } => {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    const pasteleriaId =
      decoded.pasteleria_id !== undefined && decoded.pasteleria_id !== null
        ? Number(decoded.pasteleria_id)
        : undefined;

    if (decoded.rol === Rol.REPOSTERA && (!pasteleriaId || !Number.isInteger(pasteleriaId))) {
      throw new AppError(
        401,
        'TOKEN_INVALIDO',
        'El token proporcionado es inválido o está desactualizado. Inicia sesión de nuevo.'
      );
    }

    return {
      id: Number(decoded.sub),
      rol: decoded.rol,
      ...(pasteleriaId !== undefined ? { pasteleria_id: pasteleriaId } : {}),
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (err instanceof TokenExpiredError) {
      throw new AppError(401, 'TOKEN_EXPIRADO', 'El token ha expirado. Inicia sesión de nuevo.');
    }
    throw new AppError(401, 'TOKEN_INVALIDO', 'El token proporcionado es inválido.');
  }
};

export const authenticateJWT = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'TOKEN_REQUERIDO', 'Se requiere un token de autenticación.'));
  }

  try {
    req.user = verifyAndDecodeToken(authHeader.split(' ')[1]);
    next();
  } catch (err) {
    next(err);
  }
};

export const optionalAuthenticateJWT = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next();
  }

  if (!authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'TOKEN_INVALIDO', 'El token proporcionado es inválido.'));
  }

  try {
    req.user = verifyAndDecodeToken(authHeader.split(' ')[1]);
    next();
  } catch (err) {
    next(err);
  }
};

export const requireRole = (rolesPermitidos: Rol[], mensajeError: string) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !rolesPermitidos.includes(req.user.rol)) {
      return next(new AppError(403, 'ROL_NO_AUTORIZADO', mensajeError));
    }
    next();
  };
};