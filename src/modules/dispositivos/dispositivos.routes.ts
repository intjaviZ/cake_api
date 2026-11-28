import { Router } from 'express';
import { Rol } from '@prisma/client';
import { authenticateJWT, requireRole } from '../../shared/middlewares/auth.middleware';
import * as controller from './dispositivos.controller';

const router = Router();

const rolesPermitidos = [Rol.CLIENTE, Rol.REPOSTERA];
const errorRol = 'Se requiere autenticación como CLIENTE o REPOSTERA.';

router.post(
  '/token',
  authenticateJWT,
  requireRole(rolesPermitidos, errorRol),
  controller.registrarToken,
);

router.delete(
  '/token',
  authenticateJWT,
  requireRole(rolesPermitidos, errorRol),
  controller.desvincularToken,
);

export default router;
