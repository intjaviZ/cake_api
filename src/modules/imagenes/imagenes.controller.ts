import { Request, Response, NextFunction } from 'express';
import { ImagenesService } from './imagenes.service';

export class ImagenesController {
  constructor(private readonly imagenesService: ImagenesService) {}

  subir = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.imagenesService.subirImagen(
        req.user!,
        req.file,
        req.body?.proposito
      );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  obtenerPorId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { absolutePath, tipo_mime } =
        await this.imagenesService.obtenerImagenParaDescarga(req.params.id, req.user);

      res.setHeader('Content-Type', tipo_mime);
      res.sendFile(absolutePath, (err) => {
        if (err && !res.headersSent) {
          next(err);
        }
      });
    } catch (error) {
      next(error);
    }
  };
}
