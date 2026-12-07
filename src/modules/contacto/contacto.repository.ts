import { MensajeContacto, Prisma, PrismaClient, Rol } from '@prisma/client';
import {
  CreateMensajeContactoPersistenceInput,
  ListMensajesContactoFilter,
} from './contacto.dto';

export interface IContactoRepository {
  create(data: CreateMensajeContactoPersistenceInput): Promise<MensajeContacto>;
  findManyPaginated(
    filters: ListMensajesContactoFilter
  ): Promise<{ mensajes: MensajeContacto[]; total: number }>;
}

export class PrismaContactoRepository implements IContactoRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateMensajeContactoPersistenceInput): Promise<MensajeContacto> {
    return this.prisma.mensajeContacto.create({
      data: {
        usuario_id: data.usuario_id,
        pasteleria_id: data.pasteleria_id,
        nombre: data.nombre,
        email: data.email,
        telefono: data.telefono,
        asunto: data.asunto,
        mensaje: data.mensaje,
      },
    });
  }

  async findManyPaginated(
    filters: ListMensajesContactoFilter
  ): Promise<{ mensajes: MensajeContacto[]; total: number }> {
    const where: Prisma.MensajeContactoWhereInput =
      filters.rol === Rol.REPOSTERA && filters.pasteleriaId !== undefined
        ? {
            OR: [
              { usuario_id: filters.usuarioId },
              { pasteleria_id: filters.pasteleriaId },
            ],
          }
        : {
            usuario_id: filters.usuarioId,
          };

    const skip = (filters.page - 1) * filters.limit;

    const [mensajes, total] = await Promise.all([
      this.prisma.mensajeContacto.findMany({
        where,
        skip,
        take: filters.limit,
        orderBy: [{ fecha_creacion: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.mensajeContacto.count({ where }),
    ]);

    return { mensajes, total };
  }
}
