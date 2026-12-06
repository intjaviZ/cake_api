import { PropositoImagen, Rol } from '@prisma/client';
import { AppError } from '../../shared/errors/AppError';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from './imagenes.dto';
import { IImagenesRepository } from './imagenes.repository';
import { IImageStorage } from './imagenes.storage';

export interface UploadedImageFile {
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export class ImagenesService {
  constructor(
    private readonly imagenesRepo: IImagenesRepository,
    private readonly imageStorage: IImageStorage
  ) {}

  private formatIsoUtc(date: Date): string {
    return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  async subirImagen(
    user: { id: number; rol: Rol },
    file: UploadedImageFile | undefined,
    propositoRaw: unknown
  ) {
    if (!file) {
      throw new AppError(400, 'ARCHIVO_REQUERIDO', 'Debe enviar el archivo en el campo archivo.', [
        { campo: 'archivo', valor_recibido: null },
      ]);
    }

    const propositosValidos = Object.values(PropositoImagen);
    if (
      typeof propositoRaw !== 'string' ||
      !propositosValidos.includes(propositoRaw as PropositoImagen)
    ) {
      throw new AppError(
        422,
        'PROPOSITO_INVALIDO',
        'El propósito debe ser REFERENCIA_PEDIDO o PUBLICACION.',
        [{ campo: 'proposito', valor_recibido: propositoRaw ?? null }]
      );
    }

    const proposito = propositoRaw as PropositoImagen;

    const rolPermitido =
      (user.rol === Rol.CLIENTE && proposito === PropositoImagen.REFERENCIA_PEDIDO) ||
      (user.rol === Rol.REPOSTERA && proposito === PropositoImagen.PUBLICACION);

    if (!rolPermitido) {
      throw new AppError(
        403,
        'ROL_NO_AUTORIZADO',
        `El rol ${user.rol} no puede subir imágenes con propósito ${proposito}.`,
        [{ campo: 'proposito', valor_recibido: proposito }]
      );
    }

    if (
      !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.mimetype)
    ) {
      throw new AppError(
        415,
        'FORMATO_NO_SOPORTADO',
        'Formato de imagen no soportado. Use JPEG, PNG o WEBP.',
        [{ campo: 'archivo', tipo_mime: file.mimetype }]
      );
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new AppError(
        413,
        'IMAGEN_DEMASIADO_GRANDE',
        'La imagen no puede superar 5 MB.',
        [
          {
            campo: 'archivo',
            tamano_bytes: file.size,
            maximo_bytes: MAX_IMAGE_SIZE_BYTES,
          },
        ]
      );
    }

    const rutaArchivo = await this.imageStorage.save(file.buffer, file.mimetype);

    try {
      const imagen = await this.imagenesRepo.create({
        usuario_id: user.id,
        proposito,
        ruta_archivo: rutaArchivo,
        tipo_mime: file.mimetype,
        tamano_bytes: file.size,
      });

      return {
        id: imagen.id,
        proposito: imagen.proposito,
        url: `/api/v1/imagenes/${imagen.id}`,
        tipo_mime: imagen.tipo_mime,
        tamano_bytes: imagen.tamano_bytes,
        fecha_subida: this.formatIsoUtc(imagen.fecha_subida),
      };
    } catch (err) {
      await this.imageStorage.delete(rutaArchivo).catch(() => {});
      throw err;
    }
  }

  async obtenerImagenParaDescarga(
    idParam: string,
    user?: { id: number; rol: Rol; pasteleria_id?: number }
  ) {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id < 1) {
      throw new AppError(400, 'PARAMETRO_INVALIDO', 'El id de la imagen debe ser numérico.', [
        { campo: 'id', valor_recibido: idParam },
      ]);
    }

    const imagen = await this.imagenesRepo.findByIdWithRelations(id);
    if (!imagen) {
      throw new AppError(404, 'IMAGEN_NO_ENCONTRADA', `No se encontró la imagen ${id}.`, []);
    }

    if (imagen.proposito === PropositoImagen.REFERENCIA_PEDIDO) {
      if (!user) {
        throw new AppError(
          401,
          'TOKEN_REQUERIDO',
          'Se requiere autenticación para acceder a imágenes de referencia.'
        );
      }

      if (user.rol === Rol.CLIENTE && imagen.usuario_id !== user.id) {
        throw new AppError(404, 'IMAGEN_NO_ENCONTRADA', `No se encontró la imagen ${id}.`, []);
      }

      if (
        user.rol === Rol.REPOSTERA &&
        (!imagen.item_pedido || imagen.item_pedido.pedido.pasteleria_id !== user.pasteleria_id)
      ) {
        throw new AppError(404, 'IMAGEN_NO_ENCONTRADA', `No se encontró la imagen ${id}.`, []);
      }
    }

    const exists = await this.imageStorage.exists(imagen.ruta_archivo);
    if (!exists) {
      throw new AppError(404, 'IMAGEN_NO_ENCONTRADA', `No se encontró la imagen ${id}.`, []);
    }

    return {
      absolutePath: this.imageStorage.resolveAbsolutePath(imagen.ruta_archivo),
      tipo_mime: imagen.tipo_mime,
    };
  }

  async eliminarImagen(id: number): Promise<void> {
    const imagen = await this.imagenesRepo.findByIdWithRelations(id);
    if (!imagen) {
      return;
    }
    await this.imagenesRepo.deleteById(id);
    await this.imageStorage.delete(imagen.ruta_archivo);
  }

  async limpiarImagenesHuerfanas(horasAntiguedad = 24): Promise<number> {
    const cutoff = new Date(Date.now() - horasAntiguedad * 60 * 60 * 1000);
    const huerfanas = await this.imagenesRepo.findOrphanedOlderThan(cutoff);

    for (const img of huerfanas) {
      await this.imagenesRepo.deleteById(img.id);
      await this.imageStorage.delete(img.ruta_archivo);
    }

    return huerfanas.length;
  }
}
