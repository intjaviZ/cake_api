import { PlataformaDispositivo } from '@prisma/client';
import { AppError } from '../../shared/errors/AppError';
import { IDispositivosRepository, UpsertResult } from './dispositivos.repository';
import { RegistrarTokenDTO, DesvincularTokenDTO } from './dispositivos.dto';

export interface TokenRegistradoResponse {
  id: number;
  plataforma: PlataformaDispositivo;
  fecha_actualizacion: string;
  wasCreated: boolean;
}

export interface TokenDesvinculadoResponse {
  desvinculado: boolean;
}

export class DispositivosService {
  constructor(private readonly repo: IDispositivosRepository) {}

  async registrarToken(usuarioId: number, body: unknown): Promise<TokenRegistradoResponse> {
    // Validación básica de cuerpo
    if (!body || typeof body !== 'object') {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El cuerpo de la solicitud es inválido.');
    }

    const dto = body as Record<string, unknown>;

    if (!('token' in dto) || typeof dto.token !== 'string') {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El campo "token" es requerido y debe ser una cadena de texto.');
    }

    const tokenStr = dto.token;

    if (tokenStr.trim().length === 0 || tokenStr.length > 4096) {
      throw new AppError(422, 'TOKEN_DISPOSITIVO_INVALIDO', 'El token debe tener entre 1 y 4096 caracteres.');
    }

    // Plataforma: opcional, si está presente sólo acepta ANDROID
    let plataforma: PlataformaDispositivo = PlataformaDispositivo.ANDROID;
    if ('plataforma' in dto) {
      if (dto.plataforma !== 'ANDROID') {
        throw new AppError(422, 'PLATAFORMA_NO_SOPORTADA', `La plataforma "${dto.plataforma}" no está soportada. Use "ANDROID".`);
      }
      plataforma = PlataformaDispositivo.ANDROID;
    }

    const result: UpsertResult = await this.repo.upsertToken(usuarioId, tokenStr, plataforma);

    return {
      id: result.dispositivo.id,
      plataforma: result.dispositivo.plataforma,
      fecha_actualizacion: result.dispositivo.fecha_actualizacion
        .toISOString()
        .replace(/\.\d{3}Z$/, 'Z'),
      wasCreated: result.wasCreated,
    };
  }

  async desvincularToken(usuarioId: number, body: unknown): Promise<TokenDesvinculadoResponse> {
    if (!body || typeof body !== 'object') {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El cuerpo de la solicitud es inválido.');
    }

    const dto = body as Record<string, unknown>;

    if (!('token' in dto) || typeof dto.token !== 'string') {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El campo "token" es requerido y debe ser una cadena de texto.');
    }

    const desvinculado = await this.repo.desvincularToken(usuarioId, dto.token);
    return { desvinculado };
  }
}
