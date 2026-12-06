import { Prisma, PrismaClient, Publicacion } from '@prisma/client';
import {
  CreatePublicacionPersistenceInput,
  ListPublicacionesQueryDTO,
  UpdatePublicacionPersistenceInput,
} from './publicaciones.dto';

export type PublicacionWithRelations = Publicacion & {
  sabor: { nombre: string };
  pasteleria: { id: number; nombre: string };
};

export interface IPublicacionesRepository {
  create(data: CreatePublicacionPersistenceInput): Promise<PublicacionWithRelations>;
  findById(id: number): Promise<PublicacionWithRelations | null>;
  findManyPaginated(
    filters: ListPublicacionesQueryDTO
  ): Promise<{ publicaciones: PublicacionWithRelations[]; total: number }>;
  update(
    id: number,
    data: UpdatePublicacionPersistenceInput
  ): Promise<PublicacionWithRelations>;
  setActiva(id: number, activa: boolean): Promise<Publicacion>;
}

const publicacionInclude = {
  sabor: { select: { nombre: true } },
  pasteleria: { select: { id: true, nombre: true } },
};

export class PrismaPublicacionesRepository implements IPublicacionesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(
    data: CreatePublicacionPersistenceInput
  ): Promise<PublicacionWithRelations> {
    return this.prisma.publicacion.create({
      data: {
        pasteleria_id: data.pasteleria_id,
        titulo: data.titulo,
        descripcion: data.descripcion,
        sabor_id: data.sabor_id,
        precio_base_porcion: data.precio_base_porcion,
        porciones: data.porciones,
        precio_total: data.precio_total,
        imagen_id: data.imagen_id,
        activa: true,
      },
      include: publicacionInclude,
    });
  }

  async findById(id: number): Promise<PublicacionWithRelations | null> {
    return this.prisma.publicacion.findUnique({
      where: { id },
      include: publicacionInclude,
    });
  }

  async findManyPaginated(
    filters: ListPublicacionesQueryDTO
  ): Promise<{ publicaciones: PublicacionWithRelations[]; total: number }> {
    const where: Prisma.PublicacionWhereInput = {};

    if (!filters.incluir_inactivas) {
      where.activa = true;
      if (filters.pasteleria_id !== undefined) {
        where.pasteleria_id = filters.pasteleria_id;
      }
    } else if (filters.pasteleria_id !== undefined) {
      where.pasteleria_id = filters.pasteleria_id;
      if (filters.pasteleria_id !== filters.repostera_pasteleria_id) {
        where.activa = true;
      }
    } else {
      where.OR = [
        { activa: true },
        { pasteleria_id: filters.repostera_pasteleria_id },
      ];
    }

    if (filters.sabor_id !== undefined) {
      where.sabor_id = filters.sabor_id;
    }

    const orderBy: Prisma.PublicacionOrderByWithRelationInput[] =
      filters.orden === 'precio'
        ? [{ precio_total: filters.direccion }, { id: 'desc' }]
        : [{ fecha_publicacion: filters.direccion }, { id: 'desc' }];

    const skip = (filters.page - 1) * filters.limit;

    const [publicaciones, total] = await Promise.all([
      this.prisma.publicacion.findMany({
        where,
        skip,
        take: filters.limit,
        orderBy,
        include: publicacionInclude,
      }),
      this.prisma.publicacion.count({ where }),
    ]);

    return { publicaciones, total };
  }

  async update(
    id: number,
    data: UpdatePublicacionPersistenceInput
  ): Promise<PublicacionWithRelations> {
    return this.prisma.publicacion.update({
      where: { id },
      data,
      include: publicacionInclude,
    });
  }

  async setActiva(id: number, activa: boolean): Promise<Publicacion> {
    return this.prisma.publicacion.update({
      where: { id },
      data: { activa },
    });
  }
}
