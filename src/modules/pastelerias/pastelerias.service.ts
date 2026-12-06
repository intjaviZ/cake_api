import { Pasteleria } from '@prisma/client';
import { AppError } from '../../shared/errors/AppError';
import { IPasteleriasRepository } from './pastelerias.repository';

export class PasteleriasService {
  constructor(private readonly pasteleriasRepo: IPasteleriasRepository) {}

  private formatIsoUtc(date: Date): string {
    return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  private formatPasteleria(p: Pasteleria) {
    return {
      id: p.id,
      nombre: p.nombre,
      descripcion: p.descripcion,
      activa: p.activa,
      fecha_creacion: this.formatIsoUtc(p.fecha_creacion),
    };
  }

  async listarPastelerias(query: Record<string, any>) {
    let q: string | undefined;
    if (query.q !== undefined) {
      if (typeof query.q !== 'string') {
        throw new AppError(400, 'PARAMETRO_INVALIDO', 'El parámetro q debe ser texto.', [
          { campo: 'q', valor_recibido: query.q },
        ]);
      }
      const trimmed = query.q.trim();
      if (trimmed.length > 0) {
        q = trimmed;
      }
    }

    const page = query.page !== undefined ? Number(query.page) : 1;
    const limit = query.limit !== undefined ? Number(query.limit) : 12;

    if (!Number.isInteger(page) || page < 1) {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        'El parámetro page debe ser un entero mayor o igual a 1.',
        [{ campo: 'page', valor_recibido: query.page }]
      );
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new AppError(400, 'PARAMETRO_INVALIDO', 'El parámetro limit debe estar entre 1 y 50.', [
        { campo: 'limit', valor_recibido: query.limit },
      ]);
    }

    const { pastelerias, total } = await this.pasteleriasRepo.findManyActivasPaginated({
      q,
      page,
      limit,
    });

    return {
      data: pastelerias.map((p) => this.formatPasteleria(p)),
      paginacion: {
        page,
        limit,
        total_registros: total,
        total_paginas: Math.ceil(total / limit) || 1,
      },
    };
  }

  async obtenerPasteleriaPorId(idParam: string) {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id < 1) {
      throw new AppError(400, 'PARAMETRO_INVALIDO', 'El id de la pastelería debe ser numérico.', [
        { campo: 'id', valor_recibido: idParam },
      ]);
    }

    const pasteleria = await this.pasteleriasRepo.findById(id);
    if (!pasteleria || !pasteleria.activa) {
      throw new AppError(
        404,
        'PASTELERIA_NO_ENCONTRADA',
        `No se encontró la pastelería ${id}.`,
        []
      );
    }

    return this.formatPasteleria(pasteleria);
  }
}
