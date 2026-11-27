import { Router } from 'express';
import { Rol } from '@prisma/client';
import { prisma } from '../../config/database';
import {
  authenticateJWT,
  optionalAuthenticateJWT,
  requireRole,
} from '../../shared/middlewares/auth.middleware';
import { PrismaCatalogoRepository } from '../catalogo/catalogo.repository';
import { PrismaImagenesRepository } from '../imagenes/imagenes.repository';
import { LocalDiskImageStorage } from '../imagenes/imagenes.storage';
import { ImagenesService } from '../imagenes/imagenes.service';
import { PrismaPublicacionesRepository } from './publicaciones.repository';
import { PublicacionesService } from './publicaciones.service';
import { PublicacionesController } from './publicaciones.controller';

const router = Router();
const publicacionesRepo = new PrismaPublicacionesRepository(prisma);
const catalogoRepo = new PrismaCatalogoRepository(prisma);
const imagenesRepo = new PrismaImagenesRepository(prisma);
const imageStorage = new LocalDiskImageStorage();
const imagenesService = new ImagenesService(imagenesRepo, imageStorage);
const publicacionesService = new PublicacionesService(
  publicacionesRepo,
  catalogoRepo,
  imagenesRepo,
  imagenesService
);
const controller = new PublicacionesController(publicacionesService);

router.get('/', optionalAuthenticateJWT, controller.listar);
router.get('/:id', optionalAuthenticateJWT, controller.obtenerPorId);

router.post(
  '/',
  authenticateJWT,
  requireRole([Rol.REPOSTERA], 'Solo la REPOSTERA puede crear publicaciones.'),
  controller.crear
);

router.patch(
  '/:id',
  authenticateJWT,
  requireRole([Rol.REPOSTERA], 'Solo la REPOSTERA puede actualizar publicaciones.'),
  controller.actualizar
);

router.post(
  '/:id/despublicar',
  authenticateJWT,
  requireRole([Rol.REPOSTERA], 'Solo la REPOSTERA puede despublicar publicaciones.'),
  controller.despublicar
);

router.post(
  '/:id/publicar',
  authenticateJWT,
  requireRole([Rol.REPOSTERA], 'Solo la REPOSTERA puede publicar publicaciones.'),
  controller.publicar
);

export default router;
