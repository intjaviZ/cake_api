import { Router } from 'express';
import { Rol } from '@prisma/client';
import { prisma } from '../../config/database';
import {
  authenticateJWT,
  optionalAuthenticateJWT,
  requireRole,
} from '../../shared/middlewares/auth.middleware';
import { PrismaImagenesRepository } from './imagenes.repository';
import { LocalDiskImageStorage } from './imagenes.storage';
import { ImagenesService } from './imagenes.service';
import { ImagenesController } from './imagenes.controller';
import { uploadSingleImage } from './imagenes.upload';

const router = Router();
const imagenesRepo = new PrismaImagenesRepository(prisma);
const imageStorage = new LocalDiskImageStorage();
export const imagenesService = new ImagenesService(imagenesRepo, imageStorage);
const controller = new ImagenesController(imagenesService);

router.post(
  '/',
  authenticateJWT,
  requireRole([Rol.CLIENTE, Rol.REPOSTERA], 'No autorizado para subir imágenes.'),
  uploadSingleImage,
  controller.subir
);

router.get('/:id', optionalAuthenticateJWT, controller.obtenerPorId);

export default router;
