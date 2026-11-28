import { Request, Response, NextFunction } from 'express';
import { DispositivosService } from './dispositivos.service';
import { PrismaDispositivosRepository } from './dispositivos.repository';

const repo = new PrismaDispositivosRepository();
const service = new DispositivosService(repo);

export const registrarToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const usuarioId = req.user!.id;
    const result = await service.registrarToken(usuarioId, req.body);
    const { wasCreated, ...responseBody } = result;
    res.status(wasCreated ? 201 : 200).json(responseBody);
  } catch (error) {
    next(error);
  }
};

export const desvincularToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const usuarioId = req.user!.id;
    const result = await service.desvincularToken(usuarioId, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
