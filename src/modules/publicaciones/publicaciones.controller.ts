import { Request, Response, NextFunction } from 'express';
import { PublicacionesService } from './publicaciones.service';

export class PublicacionesController {
  constructor(private readonly publicacionesService: PublicacionesService) {}

  listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.publicacionesService.listarPublicaciones(
        req.user,
        req.query
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  obtenerPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.publicacionesService.obtenerPublicacionPorId(
        req.params.id,
        req.user
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.publicacionesService.crearPublicacion(
        req.user!.id,
        req.body
      );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  actualizar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.publicacionesService.actualizarPublicacion(
        req.params.id,
        req.user!.id,
        req.body
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  despublicar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.publicacionesService.despublicar(req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  publicar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.publicacionesService.publicar(req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
