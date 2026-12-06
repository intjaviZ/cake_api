import { Request, Response, NextFunction } from 'express';
import { PasteleriasService } from './pastelerias.service';

export class PasteleriasController {
  constructor(private readonly pasteleriasService: PasteleriasService) {}

  listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.pasteleriasService.listarPastelerias(req.query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  obtenerPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.pasteleriasService.obtenerPasteleriaPorId(req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
