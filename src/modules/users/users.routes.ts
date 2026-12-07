import { Router } from 'express';
import { Rol } from '@prisma/client';
import { prisma } from '../../config/database';
import { authenticateJWT, requireRole } from '../../shared/middlewares/auth.middleware';
import { PrismaUsersRepository } from './users.repository';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

const router = Router();
const usersRepo = new PrismaUsersRepository(prisma);
const usersService = new UsersService(usersRepo);
const controller = new UsersController(usersService);

const rolesPermitidos = [Rol.CLIENTE, Rol.REPOSTERA];
const errorRol = 'Se requiere autenticación como CLIENTE o REPOSTERA.';

router.get(
  '/me',
  authenticateJWT,
  requireRole(rolesPermitidos, errorRol),
  controller.me
);

export default router;
