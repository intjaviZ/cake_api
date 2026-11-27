import { Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import { AppError } from '../../shared/errors/AppError';
import { MAX_IMAGE_SIZE_BYTES } from './imagenes.dto';

const HARD_UPLOAD_LIMIT_BYTES = 20 * 1024 * 1024; // 20 MB to avoid DoS while allowing exact size reporting

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: HARD_UPLOAD_LIMIT_BYTES,
    files: 1,
  },
});

export const uploadSingleImage = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const middleware = upload.single('archivo');
  middleware(req, res, (err: unknown) => {
    if (!err) {
      return next();
    }

    if (err instanceof MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const contentLength = Number(req.headers['content-length']) || undefined;
        return next(
          new AppError(
            413,
            'IMAGEN_DEMASIADO_GRANDE',
            'La imagen no puede superar 5 MB.',
            [
              {
                campo: 'archivo',
                ...(contentLength ? { tamano_bytes: contentLength } : {}),
                maximo_bytes: MAX_IMAGE_SIZE_BYTES,
              },
            ]
          )
        );
      }

      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new AppError(
            400,
            'ARCHIVO_REQUERIDO',
            'El archivo debe enviarse en el campo archivo.',
            [{ campo: err.field ?? 'archivo' }]
          )
        );
      }

      return next(
        new AppError(400, 'CUERPO_INVALIDO', 'Error al procesar el archivo enviado.')
      );
    }

    return next(err);
  });
};
