import { Pasteleria, Prisma, PrismaClient } from '@prisma/client';
import { ListPasteleriasQueryDTO } from './pastelerias.dto';

export interface IPasteleriasRepository {
  findById(id: number): Promise<Pasteleria | null>;
  findManyActivasPaginated(
    filters: ListPasteleriasQueryDTO
  ): Promise<{ pastelerias: Pasteleria[]; total: number }>;
}

export class PrismaPasteleriasRepository implements IPasteleriasRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: number): Promise<Pasteleria | null> {
    return this.prisma.pasteleria.findUnique({
      where: { id },
    });
  }

  async findManyActivasPaginated(
    filters: ListPasteleriasQueryDTO
  ): Promise<{ pastelerias: Pasteleria[]; total: number }> {
    const where: Prisma.PasteleriaWhereInput = {
      activa: true,
    };

    if (filters.q) {
      where.nombre = {
        contains: filters.q,
      };
    }

    const skip = (filters.page - 1) * filters.limit;

    const [pastelerias, total] = await Promise.all([
      this.prisma.pasteleria.findMany({
        where,
        skip,
        take: filters.limit,
        orderBy: [{ fecha_creacion: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.pasteleria.count({ where }),
    ]);

    return { pastelerias, total };
  }
}
