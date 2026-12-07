import { Router } from 'express';
import { Rol } from '@prisma/client';
import { prisma } from '../../config/database';
import { authenticateJWT, requireRole } from '../../shared/middlewares/auth.middleware';
import { PrismaPasteleriasRepository } from '../pastelerias/pastelerias.repository';
import { PrismaContactoRepository } from './contacto.repository';
import { ContactoService } from './contacto.service';
import { ContactoController } from './contacto.controller';

const router = Router();
const contactoRepo = new PrismaContactoRepository(prisma);
const pasteleriasRepo = new PrismaPasteleriasRepository(prisma);
const contactoService = new ContactoService(contactoRepo, pasteleriasRepo);
const controller = new ContactoController(contactoService);

const rolesPermitidos = [Rol.CLIENTE, Rol.REPOSTERA];
const errorRol = 'Se requiere autenticación como CLIENTE o REPOSTERA.';

router.get('/info', controller.obtenerInfo);

router.post(
  '/',
  authenticateJWT,
  requireRole(rolesPermitidos, errorRol),
  controller.crear
);

router.get(
  '/',
  authenticateJWT,
  requireRole(rolesPermitidos, errorRol),
  controller.listar
);

export default router;
