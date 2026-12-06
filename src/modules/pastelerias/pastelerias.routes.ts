import { Router } from 'express';
import { prisma } from '../../config/database';
import { PrismaPasteleriasRepository } from './pastelerias.repository';
import { PasteleriasService } from './pastelerias.service';
import { PasteleriasController } from './pastelerias.controller';

const router = Router();
const pasteleriasRepo = new PrismaPasteleriasRepository(prisma);
const pasteleriasService = new PasteleriasService(pasteleriasRepo);
const controller = new PasteleriasController(pasteleriasService);

router.get('/', controller.listar);
router.get('/:id', controller.obtenerPorId);

export default router;
