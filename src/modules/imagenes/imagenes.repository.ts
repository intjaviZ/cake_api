import { Imagen, PrismaClient } from '@prisma/client';
import { CreateImagenPersistenceInput } from './imagenes.dto';

export type ImagenWithRelations = Imagen & {
  publicacion: { id: number; activa: boolean } | null;
  item_pedido: { id: number; pedido: { pasteleria_id: number } } | null;
};

export interface IImagenesRepository {
  create(data: CreateImagenPersistenceInput): Promise<Imagen>;
  findByIdWithRelations(id: number): Promise<ImagenWithRelations | null>;
  deleteById(id: number): Promise<void>;
  findOrphanedOlderThan(cutoffDate: Date): Promise<Imagen[]>;
}

export class PrismaImagenesRepository implements IImagenesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateImagenPersistenceInput): Promise<Imagen> {
    return this.prisma.imagen.create({
      data: {
        usuario_id: data.usuario_id,
        proposito: data.proposito,
        ruta_archivo: data.ruta_archivo,
        tipo_mime: data.tipo_mime,
        tamano_bytes: data.tamano_bytes,
      },
    });
  }

  async findByIdWithRelations(id: number): Promise<ImagenWithRelations | null> {
    return this.prisma.imagen.findUnique({
      where: { id },
      include: {
        publicacion: { select: { id: true, activa: true } },
        item_pedido: {
          select: {
            id: true,
            pedido: { select: { pasteleria_id: true } },
          },
        },
      },
    });
  }

  async deleteById(id: number): Promise<void> {
    await this.prisma.imagen.delete({ where: { id } });
  }

  async findOrphanedOlderThan(cutoffDate: Date): Promise<Imagen[]> {
    return this.prisma.imagen.findMany({
      where: {
        fecha_subida: { lt: cutoffDate },
        publicacion: null,
        item_pedido: null,
      },
    });
  }
}
