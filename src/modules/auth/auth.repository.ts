import { PrismaClient, Usuario, Pasteleria, Rol } from '@prisma/client';

export type UsuarioWithPasteleria = Usuario & {
  pasteleria: { id: number; nombre: string } | null;
};

export interface IAuthRepository {
  findByEmail(email: string): Promise<UsuarioWithPasteleria | null>;
  findPasteleriaByNombre(nombre: string): Promise<Pasteleria | null>;
  createCliente(data: {
    nombre: string;
    telefono: string;
    email: string;
    passwordHash: string;
  }): Promise<Usuario>;
  createBakeryAndRepostera(data: {
    pasteleria: {
      nombre: string;
      descripcion: string | null;
    };
    repostera: {
      nombre: string;
      telefono: string;
      email: string;
      passwordHash: string;
    };
  }): Promise<{ pasteleria: Pasteleria; usuario: Usuario }>;
}

export class PrismaAuthRepository implements IAuthRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<UsuarioWithPasteleria | null> {
    return this.prisma.usuario.findUnique({
      where: { email },
      include: {
        pasteleria: { select: { id: true, nombre: true } },
      },
    });
  }

  async findPasteleriaByNombre(nombre: string): Promise<Pasteleria | null> {
    // MySQL utf8mb4_unicode_ci compara sin distinguir mayúsculas/minúsculas
    return this.prisma.pasteleria.findUnique({
      where: { nombre },
    });
  }

  async createCliente(data: {
    nombre: string;
    telefono: string;
    email: string;
    passwordHash: string;
  }): Promise<Usuario> {
    return this.prisma.usuario.create({
      data: {
        nombre: data.nombre,
        telefono: data.telefono,
        email: data.email,
        password: data.passwordHash,
        rol: Rol.CLIENTE, // Fuerza siempre CLIENTE
      },
    });
  }

  async createBakeryAndRepostera(data: {
    pasteleria: {
      nombre: string;
      descripcion: string | null;
    };
    repostera: {
      nombre: string;
      telefono: string;
      email: string;
      passwordHash: string;
    };
  }): Promise<{ pasteleria: Pasteleria; usuario: Usuario }> {
    return this.prisma.$transaction(async (tx) => {
      const pasteleria = await tx.pasteleria.create({
        data: {
          nombre: data.pasteleria.nombre,
          descripcion: data.pasteleria.descripcion,
          activa: true,
        },
      });

      const usuario = await tx.usuario.create({
        data: {
          nombre: data.repostera.nombre,
          telefono: data.repostera.telefono,
          email: data.repostera.email,
          password: data.repostera.passwordHash,
          rol: Rol.REPOSTERA,
          pasteleria_id: pasteleria.id,
        },
      });

      return { pasteleria, usuario };
    });
  }
}
