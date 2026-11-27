import { Prisma, PrismaClient, Publicacion } from '@prisma/client';
import {
  CreatePublicacionPersistenceInput,
  ListPublicacionesQueryDTO,
  UpdatePublicacionPersistenceInput,
} from './publicaciones.dto';

export type PublicacionWithSabor = Publicacion & {
  sabor: { nombre: string };
};

export interface IPublicacionesRepository {
  create(data: CreatePublicacionPersistenceInput): Promise<PublicacionWithSabor>;
  findById(id: number): Promise<PublicacionWithSabor | null>;
  findManyPaginated(
    filters: ListPublicacionesQueryDTO
  ): Promise<{ publicaciones: PublicacionWithSabor[]; total: number }>;
  update(
    id: number,
    data: UpdatePublicacionPersistenceInput
  ): Promise<PublicacionWithSabor>;
  setActiva(id: number, activa: boolean): Promise<Publicacion>;
}

export class PrismaPublicacionesRepository implements IPublicacionesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(
    data: CreatePublicacionPersistenceInput
  ): Promise<PublicacionWithSabor> {
    return this.prisma.publicacion.create({
      data: {
        titulo: data.titulo,
        descripcion: data.descripcion,
        sabor_id: data.sabor_id,
        precio_base_porcion: data.precio_base_porcion,
        imagen_id: data.imagen_id,
        activa: true,
      },
      include: {
        sabor: { select: { nombre: true } },
      },
    });
  }

  async findById(id: number): Promise<PublicacionWithSabor | null> {
    return this.prisma.publicacion.findUnique({
      where: { id },
      include: {
        sabor: { select: { nombre: true } },
      },
    });
  }

  async findManyPaginated(
    filters: ListPublicacionesQueryDTO
  ): Promise<{ publicaciones: PublicacionWithSabor[]; total: number }> {
    const where: Prisma.PublicacionWhereInput = {};

    if (!filters.incluir_inactivas) {
      where.activa = true;
    }

    if (filters.sabor_id !== undefined) {
      where.sabor_id = filters.sabor_id;
    }

    const orderBy: Prisma.PublicacionOrderByWithRelationInput[] =
      filters.orden === 'precio'
        ? [{ precio_base_porcion: filters.direccion }, { id: 'desc' }]
        : [{ fecha_publicacion: filters.direccion }, { id: 'desc' }];

    const skip = (filters.page - 1) * filters.limit;

    const [publicaciones, total] = await Promise.all([
      this.prisma.publicacion.findMany({
        where,
        skip,
        take: filters.limit,
        orderBy,
        include: {
          sabor: { select: { nombre: true } },
        },
      }),
      this.prisma.publicacion.count({ where }),
    ]);

    return { publicaciones, total };
  }

  async update(
    id: number,
    data: UpdatePublicacionPersistenceInput
  ): Promise<PublicacionWithSabor> {
    return this.prisma.publicacion.update({
      where: { id },
      data,
      include: {
        sabor: { select: { nombre: true } },
      },
    });
  }

  async setActiva(id: number, activa: boolean): Promise<Publicacion> {
    return this.prisma.publicacion.update({
      where: { id },
      data: { activa },
    });
  }
}
