import { PrismaClient, Usuario } from '@prisma/client';

export type UsuarioPerfil = Usuario & {
  pasteleria: { id: number; nombre: string } | null;
};

export interface IUsersRepository {
  findByIdWithPasteleria(id: number): Promise<UsuarioPerfil | null>;
}

export class PrismaUsersRepository implements IUsersRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByIdWithPasteleria(id: number): Promise<UsuarioPerfil | null> {
    return this.prisma.usuario.findUnique({
      where: { id },
      include: {
        pasteleria: { select: { id: true, nombre: true } },
      },
    });
  }
}
