import { PropositoImagen } from '@prisma/client';

export const MAX_IMAGE_SIZE_BYTES = 5242880; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export interface CreateImagenPersistenceInput {
  usuario_id: number;
  proposito: PropositoImagen;
  ruta_archivo: string;
  tipo_mime: string;
  tamano_bytes: number;
}
