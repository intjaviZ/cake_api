import { MensajeContacto, Rol } from '@prisma/client';
import { env } from '../../config/env';
import { AppError } from '../../shared/errors/AppError';
import { IPasteleriasRepository } from '../pastelerias/pastelerias.repository';
import { CreateMensajeContactoDTO } from './contacto.dto';
import { IContactoRepository } from './contacto.repository';

interface AuthenticatedUser {
  id: number;
  rol: Rol;
  pasteleria_id?: number;
}

export class ContactoService {
  constructor(
    private readonly contactoRepo: IContactoRepository,
    private readonly pasteleriasRepo: IPasteleriasRepository
  ) {}

  private formatIsoUtc(date: Date): string {
    return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  private formatMensaje(m: MensajeContacto) {
    return {
      id: m.id,
      usuario_id: m.usuario_id,
      pasteleria_id: m.pasteleria_id,
      nombre: m.nombre,
      email: m.email,
      telefono: m.telefono,
      asunto: m.asunto,
      mensaje: m.mensaje,
      estado: m.estado,
      fecha_creacion: this.formatIsoUtc(m.fecha_creacion),
    };
  }

  obtenerInfoContacto() {
    return {
      nombre_negocio: env.CONTACTO_NOMBRE_NEGOCIO,
      email: env.CONTACTO_EMAIL,
      telefono: env.CONTACTO_TELEFONO,
      whatsapp: env.CONTACTO_WHATSAPP,
      horario_atencion: env.CONTACTO_HORARIO_ATENCION,
    };
  }

  async crearMensaje(user: AuthenticatedUser, dto: CreateMensajeContactoDTO) {
    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El cuerpo de la solicitud es inválido.');
    }

    // Validación de nombre
    if (
      dto.nombre === undefined ||
      dto.nombre === null ||
      (typeof dto.nombre === 'string' && dto.nombre.trim() === '')
    ) {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo nombre es obligatorio.', [
        { campo: 'nombre', valor_recibido: dto.nombre ?? null },
      ]);
    }
    if (typeof dto.nombre !== 'string') {
      throw new AppError(422, 'NOMBRE_INVALIDO', 'El nombre debe tener entre 2 y 100 caracteres.', [
        { campo: 'nombre', valor_recibido: dto.nombre },
      ]);
    }
    const nombreTrim = dto.nombre.trim();
    if (nombreTrim.length < 2 || nombreTrim.length > 100) {
      throw new AppError(422, 'NOMBRE_INVALIDO', 'El nombre debe tener entre 2 y 100 caracteres.', [
        {
          campo: 'nombre',
          valor_recibido: nombreTrim,
          longitud: nombreTrim.length,
          minimo: 2,
          maximo: 100,
        },
      ]);
    }

    // Validación de email
    if (
      dto.email === undefined ||
      dto.email === null ||
      (typeof dto.email === 'string' && dto.email.trim() === '')
    ) {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo email es obligatorio.', [
        { campo: 'email', valor_recibido: dto.email ?? null },
      ]);
    }
    if (typeof dto.email !== 'string') {
      throw new AppError(
        422,
        'EMAIL_INVALIDO',
        'El email debe tener un formato válido y máximo 150 caracteres.',
        [{ campo: 'email', valor_recibido: dto.email }]
      );
    }
    const emailNorm = dto.email.trim().toLowerCase();
    if (emailNorm.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      throw new AppError(
        422,
        'EMAIL_INVALIDO',
        'El email debe tener un formato válido y máximo 150 caracteres.',
        [{ campo: 'email', valor_recibido: dto.email }]
      );
    }

    // Validación de telefono (opcional)
    let telefonoNorm: string | null = null;
    if (dto.telefono !== undefined && dto.telefono !== null) {
      if (typeof dto.telefono !== 'string') {
        throw new AppError(
          422,
          'TELEFONO_INVALIDO',
          'El teléfono debe tener máximo 20 caracteres y contener solo dígitos, +, espacios o guiones.',
          [{ campo: 'telefono', valor_recibido: dto.telefono }]
        );
      }
      const telefonoTrim = dto.telefono.trim();
      if (telefonoTrim.length > 0) {
        if (telefonoTrim.length > 20 || !/^[0-9+\s-]+$/.test(telefonoTrim)) {
          throw new AppError(
            422,
            'TELEFONO_INVALIDO',
            'El teléfono debe tener máximo 20 caracteres y contener solo dígitos, +, espacios o guiones.',
            [{ campo: 'telefono', valor_recibido: dto.telefono }]
          );
        }
        telefonoNorm = telefonoTrim;
      }
    }

    // Validación de asunto
    if (
      dto.asunto === undefined ||
      dto.asunto === null ||
      (typeof dto.asunto === 'string' && dto.asunto.trim() === '')
    ) {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo asunto es obligatorio.', [
        { campo: 'asunto', valor_recibido: dto.asunto ?? null },
      ]);
    }
    if (typeof dto.asunto !== 'string') {
      throw new AppError(422, 'ASUNTO_INVALIDO', 'El asunto debe tener entre 3 y 120 caracteres.', [
        { campo: 'asunto', valor_recibido: dto.asunto },
      ]);
    }
    const asuntoTrim = dto.asunto.trim();
    if (asuntoTrim.length < 3 || asuntoTrim.length > 120) {
      throw new AppError(422, 'ASUNTO_INVALIDO', 'El asunto debe tener entre 3 y 120 caracteres.', [
        {
          campo: 'asunto',
          valor_recibido: asuntoTrim,
          longitud: asuntoTrim.length,
          minimo: 3,
          maximo: 120,
        },
      ]);
    }

    // Validación de mensaje
    if (
      dto.mensaje === undefined ||
      dto.mensaje === null ||
      (typeof dto.mensaje === 'string' && dto.mensaje.trim() === '')
    ) {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo mensaje es obligatorio.', [
        { campo: 'mensaje', valor_recibido: dto.mensaje ?? null },
      ]);
    }
    if (typeof dto.mensaje !== 'string') {
      throw new AppError(
        422,
        'MENSAJE_INVALIDO',
        'El mensaje debe tener entre 10 y 1000 caracteres.',
        [{ campo: 'mensaje', valor_recibido: dto.mensaje }]
      );
    }
    const mensajeTrim = dto.mensaje.trim();
    if (mensajeTrim.length < 10 || mensajeTrim.length > 1000) {
      throw new AppError(
        422,
        'MENSAJE_INVALIDO',
        'El mensaje debe tener entre 10 y 1000 caracteres.',
        [
          {
            campo: 'mensaje',
            valor_recibido: mensajeTrim,
            longitud: mensajeTrim.length,
            minimo: 10,
            maximo: 1000,
          },
        ]
      );
    }

    // Validación de pasteleria_id (opcional)
    let pasteleriaId: number | null = null;
    if (dto.pasteleria_id !== undefined && dto.pasteleria_id !== null) {
      if (
        typeof dto.pasteleria_id !== 'number' ||
        !Number.isInteger(dto.pasteleria_id) ||
        dto.pasteleria_id < 1
      ) {
        throw new AppError(
          400,
          'PARAMETRO_INVALIDO',
          'El campo pasteleria_id debe ser un entero positivo o null.',
          [{ campo: 'pasteleria_id', valor_recibido: dto.pasteleria_id }]
        );
      }

      const pasteleria = await this.pasteleriasRepo.findById(dto.pasteleria_id);
      if (!pasteleria || !pasteleria.activa) {
        throw new AppError(
          404,
          'PASTELERIA_NO_ENCONTRADA',
          `No se encontró la pastelería ${dto.pasteleria_id}.`,
          [{ campo: 'pasteleria_id', valor_recibido: dto.pasteleria_id }]
        );
      }

      pasteleriaId = dto.pasteleria_id;
    }

    const creado = await this.contactoRepo.create({
      usuario_id: user.id,
      pasteleria_id: pasteleriaId,
      nombre: nombreTrim,
      email: emailNorm,
      telefono: telefonoNorm,
      asunto: asuntoTrim,
      mensaje: mensajeTrim,
    });

    return this.formatMensaje(creado);
  }

  async listarMensajes(user: AuthenticatedUser, query: Record<string, any>) {
    const page = query.page !== undefined ? Number(query.page) : 1;
    const limit = query.limit !== undefined ? Number(query.limit) : 20;

    if (!Number.isInteger(page) || page < 1) {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        'El parámetro page debe ser un entero mayor o igual a 1.',
        [{ campo: 'page', valor_recibido: query.page }]
      );
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        'El parámetro limit debe estar entre 1 y 50.',
        [{ campo: 'limit', valor_recibido: query.limit }]
      );
    }

    const { mensajes, total } = await this.contactoRepo.findManyPaginated({
      usuarioId: user.id,
      rol: user.rol,
      pasteleriaId: user.pasteleria_id,
      page,
      limit,
    });

    return {
      data: mensajes.map((m) => this.formatMensaje(m)),
      paginacion: {
        page,
        limit,
        total_registros: total,
        total_paginas: Math.ceil(total / limit) || 1,
      },
    };
  }
}
