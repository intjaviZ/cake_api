import { PlataformaDispositivo, DispositivoUsuario } from '@prisma/client';
import { prisma } from '../../config/database';

export interface UpsertResult {
  dispositivo: Pick<DispositivoUsuario, 'id' | 'plataforma' | 'fecha_actualizacion'>;
  wasCreated: boolean;
}

export interface IDispositivosRepository {
  upsertToken(usuarioId: number, token: string, plataforma: PlataformaDispositivo): Promise<UpsertResult>;
  desvincularToken(usuarioId: number, token: string): Promise<boolean>;
}

export class PrismaDispositivosRepository implements IDispositivosRepository {
  async upsertToken(usuarioId: number, token: string, plataforma: PlataformaDispositivo): Promise<UpsertResult> {
    // Verificar si el token ya existe (para detectar creación vs. actualización)
    const existing = await prisma.dispositivoUsuario.findUnique({ where: { token } });

    const dispositivo = await prisma.dispositivoUsuario.upsert({
      where: { token },
      create: { usuario_id: usuarioId, token, plataforma },
      update: { usuario_id: usuarioId, plataforma },
      select: { id: true, plataforma: true, fecha_actualizacion: true },
    });

    // wasCreated = true sólo si el token no existía antes
    const wasCreated = existing === null;

    return { dispositivo, wasCreated };
  }

  async desvincularToken(usuarioId: number, token: string): Promise<boolean> {
    const dispositivo = await prisma.dispositivoUsuario.findUnique({ where: { token } });

    // Si no existe o pertenece a otro usuario → no revelar cuál caso, sólo false
    if (!dispositivo || dispositivo.usuario_id !== usuarioId) {
      return false;
    }

    await prisma.dispositivoUsuario.delete({ where: { token } });
    return true;
  }
}
