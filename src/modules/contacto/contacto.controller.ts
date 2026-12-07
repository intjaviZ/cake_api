import { Request, Response, NextFunction } from 'express';
import { ContactoService } from './contacto.service';

export class ContactoController {
  constructor(private readonly contactoService: ContactoService) {}

  obtenerInfo = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const result = this.contactoService.obtenerInfoContacto();
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  crear = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.contactoService.crearMensaje(req.user!, req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  listar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.contactoService.listarMensajes(
        req.user!,
        req.query as Record<string, any>
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
