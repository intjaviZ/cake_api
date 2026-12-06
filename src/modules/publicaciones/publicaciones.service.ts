import { PropositoImagen, Rol } from '@prisma/client';
import { AppError } from '../../shared/errors/AppError';
import { ICatalogoRepository } from '../catalogo/catalogo.repository';
import { IImagenesRepository } from '../imagenes/imagenes.repository';
import { ImagenesService } from '../imagenes/imagenes.service';
import {
  CreatePublicacionDTO,
  UpdatePublicacionDTO,
  UpdatePublicacionPersistenceInput,
} from './publicaciones.dto';
import {
  IPublicacionesRepository,
  PublicacionWithRelations,
} from './publicaciones.repository';

export class PublicacionesService {
  constructor(
    private readonly publicacionesRepo: IPublicacionesRepository,
    private readonly catalogoRepo: ICatalogoRepository,
    private readonly imagenesRepo: IImagenesRepository,
    private readonly imagenesService: ImagenesService
  ) {}

  private formatIsoUtc(date: Date): string {
    return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  private formatPublicacion(pub: PublicacionWithRelations) {
    return {
      id: pub.id,
      pasteleria_id: pub.pasteleria_id,
      pasteleria_nombre: pub.pasteleria.nombre,
      titulo: pub.titulo,
      descripcion: pub.descripcion,
      imagen_url: `/api/v1/imagenes/${pub.imagen_id}`,
      sabor_id: pub.sabor_id,
      sabor_nombre: pub.sabor.nombre,
      precio_base_porcion: Number(pub.precio_base_porcion),
      porciones: pub.porciones,
      precio_total: Number(pub.precio_total),
      activa: pub.activa,
      fecha_publicacion: this.formatIsoUtc(pub.fecha_publicacion),
      fecha_actualizacion: this.formatIsoUtc(pub.fecha_actualizacion),
    };
  }

  private parseIdParam(idParam: string): number {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id < 1) {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        'El id de la publicación debe ser numérico.',
        [{ campo: 'id', valor_recibido: idParam }]
      );
    }
    return id;
  }

  private validateTitulo(titulo: string): string {
    const trimmed = titulo.trim();
    if (trimmed.length < 3 || trimmed.length > 80) {
      throw new AppError(
        422,
        'TITULO_INVALIDO',
        'El título debe tener entre 3 y 80 caracteres.',
        [{ campo: 'titulo', longitud: trimmed.length, minimo: 3, maximo: 80 }]
      );
    }
    return trimmed;
  }

  private validateDescripcion(descripcion: string): string {
    const trimmed = descripcion.trim();
    if (trimmed.length > 500) {
      throw new AppError(
        422,
        'DESCRIPCION_MUY_LARGA',
        'La descripción no puede exceder 500 caracteres.',
        [{ campo: 'descripcion', longitud: trimmed.length, maximo: 500 }]
      );
    }
    return trimmed;
  }

  private validatePrecio(precio: number): number {
    const hasMaxTwoDecimals =
      Math.abs(precio * 100 - Math.round(precio * 100)) < 1e-6;
    if (precio <= 0 || !hasMaxTwoDecimals) {
      throw new AppError(
        422,
        'PRECIO_INVALIDO',
        'precio_base_porcion debe ser mayor a 0 con máximo 2 decimales.',
        [{ campo: 'precio_base_porcion', valor_recibido: precio }]
      );
    }
    return Number(precio.toFixed(2));
  }

  private validatePorciones(porciones: number): number {
    if (
      !Number.isInteger(porciones) ||
      porciones < 10 ||
      porciones > 100 ||
      porciones % 10 !== 0
    ) {
      throw new AppError(
        422,
        'PORCIONES_INVALIDAS',
        'porciones debe ser múltiplo de 10 entre 10 y 100.',
        [{ campo: 'porciones', valor_recibido: porciones }]
      );
    }
    return porciones;
  }

  private async validateSaborActivo(saborId: number): Promise<void> {
    const sabor = await this.catalogoRepo.findPastelById(saborId);
    if (!sabor || !sabor.activo) {
      throw new AppError(
        422,
        'SABOR_NO_ENCONTRADO',
        `El sabor con id ${saborId} no existe o está inactivo.`,
        [{ campo: 'sabor_id', valor_recibido: saborId }]
      );
    }
  }

  private async validateImagenParaPublicacion(
    imagenId: number,
    reposteraId: number
  ): Promise<void> {
    const imagen = await this.imagenesRepo.findByIdWithRelations(imagenId);
    if (
      !imagen ||
      imagen.proposito !== PropositoImagen.PUBLICACION ||
      imagen.usuario_id !== reposteraId ||
      imagen.publicacion !== null ||
      imagen.item_pedido !== null
    ) {
      throw new AppError(
        422,
        'IMAGEN_NO_VALIDA',
        'La imagen no existe, no corresponde a una publicación, no te pertenece o ya está asociada a otro recurso.',
        [{ campo: 'imagen_id', valor_recibido: imagenId }]
      );
    }
  }

  async listarPublicaciones(
    user: { id: number; rol: Rol; pasteleria_id?: number } | undefined,
    query: Record<string, any>
  ) {
    let pasteleriaId: number | undefined;
    if (query.pasteleria_id !== undefined) {
      pasteleriaId = Number(query.pasteleria_id);
      if (!Number.isInteger(pasteleriaId) || pasteleriaId < 1) {
        throw new AppError(
          400,
          'PARAMETRO_INVALIDO',
          'pasteleria_id debe ser un número entero positivo.',
          [{ campo: 'pasteleria_id', valor_recibido: query.pasteleria_id }]
        );
      }
    }

    let saborId: number | undefined;
    if (query.sabor_id !== undefined) {
      saborId = Number(query.sabor_id);
      if (!Number.isInteger(saborId) || saborId < 1) {
        throw new AppError(
          400,
          'PARAMETRO_INVALIDO',
          'sabor_id debe ser un número entero positivo.',
          [{ campo: 'sabor_id', valor_recibido: query.sabor_id }]
        );
      }
    }

    const orden = query.orden ?? 'fecha';
    if (orden !== 'fecha' && orden !== 'precio') {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        `El valor '${query.orden}' no es un orden válido (fecha o precio).`,
        [{ campo: 'orden', valor_recibido: query.orden }]
      );
    }

    const direccion = query.direccion ?? 'desc';
    if (direccion !== 'asc' && direccion !== 'desc') {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        `El valor '${query.direccion}' no es una dirección válida (asc o desc).`,
        [{ campo: 'direccion', valor_recibido: query.direccion }]
      );
    }

    let incluirInactivas = false;
    if (query.incluir_inactivas !== undefined) {
      if (query.incluir_inactivas !== 'true' && query.incluir_inactivas !== 'false') {
        throw new AppError(
          400,
          'PARAMETRO_INVALIDO',
          "incluir_inactivas debe ser 'true' o 'false'.",
          [{ campo: 'incluir_inactivas', valor_recibido: query.incluir_inactivas }]
        );
      }
      incluirInactivas = query.incluir_inactivas === 'true';
    }

    if (incluirInactivas && user?.rol !== Rol.REPOSTERA) {
      throw new AppError(
        403,
        'ROL_NO_AUTORIZADO',
        'Solo la REPOSTERA puede consultar publicaciones inactivas.'
      );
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
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        'El parámetro limit debe estar entre 1 y 50.',
        [{ campo: 'limit', valor_recibido: query.limit }]
      );
    }

    const { publicaciones, total } = await this.publicacionesRepo.findManyPaginated({
      pasteleria_id: pasteleriaId,
      sabor_id: saborId,
      orden,
      direccion,
      incluir_inactivas: incluirInactivas,
      repostera_pasteleria_id: user?.rol === Rol.REPOSTERA ? user.pasteleria_id : undefined,
      page,
      limit,
    });

    return {
      data: publicaciones.map((p) => this.formatPublicacion(p)),
      paginacion: {
        page,
        limit,
        total_registros: total,
        total_paginas: Math.ceil(total / limit) || 1,
      },
    };
  }

  async obtenerPublicacionPorId(
    idParam: string,
    user: { id: number; rol: Rol; pasteleria_id?: number } | undefined
  ) {
    const id = this.parseIdParam(idParam);
    const pub = await this.publicacionesRepo.findById(id);

    const esReposteraDuena =
      user?.rol === Rol.REPOSTERA && pub !== null && pub.pasteleria_id === user.pasteleria_id;

    if (!pub || (!pub.activa && !esReposteraDuena)) {
      throw new AppError(
        404,
        'PUBLICACION_NO_ENCONTRADA',
        `No se encontró la publicación ${id}.`,
        []
      );
    }

    return this.formatPublicacion(pub);
  }

  async crearPublicacion(
    repostera: { id: number; pasteleria_id: number },
    dto: CreatePublicacionDTO
  ) {
    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El cuerpo de la solicitud es inválido.');
    }

    if (
      typeof dto.titulo !== 'string' ||
      typeof dto.descripcion !== 'string' ||
      typeof dto.sabor_id !== 'number' ||
      !Number.isInteger(dto.sabor_id) ||
      dto.sabor_id < 1 ||
      typeof dto.precio_base_porcion !== 'number' ||
      !Number.isFinite(dto.precio_base_porcion) ||
      typeof dto.porciones !== 'number' ||
      !Number.isFinite(dto.porciones) ||
      typeof dto.imagen_id !== 'number' ||
      !Number.isInteger(dto.imagen_id) ||
      dto.imagen_id < 1
    ) {
      throw new AppError(
        400,
        'CUERPO_INVALIDO',
        'Faltan campos obligatorios o tienen tipos incorrectos.',
        [{ campo: 'body', valor_recibido: dto }]
      );
    }

    const titulo = this.validateTitulo(dto.titulo);
    const descripcion = this.validateDescripcion(dto.descripcion);
    const precio = this.validatePrecio(dto.precio_base_porcion);
    const porciones = this.validatePorciones(dto.porciones);
    const precioTotal = Number((precio * porciones).toFixed(2));

    await this.validateSaborActivo(dto.sabor_id);
    await this.validateImagenParaPublicacion(dto.imagen_id, repostera.id);

    const creada = await this.publicacionesRepo.create({
      pasteleria_id: repostera.pasteleria_id,
      titulo,
      descripcion,
      sabor_id: dto.sabor_id,
      precio_base_porcion: precio,
      porciones,
      precio_total: precioTotal,
      imagen_id: dto.imagen_id,
    });

    return this.formatPublicacion(creada);
  }

  async actualizarPublicacion(
    idParam: string,
    repostera: { id: number; pasteleria_id: number },
    dto: UpdatePublicacionDTO
  ) {
    const id = this.parseIdParam(idParam);

    const existente = await this.publicacionesRepo.findById(id);
    if (!existente || existente.pasteleria_id !== repostera.pasteleria_id) {
      throw new AppError(
        404,
        'PUBLICACION_NO_ENCONTRADA',
        `No se encontró la publicación ${id}.`,
        []
      );
    }

    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El cuerpo de la solicitud es inválido.');
    }

    const updateData: UpdatePublicacionPersistenceInput = {};
    let hasChanges = false;

    if (dto.titulo !== undefined) {
      if (typeof dto.titulo !== 'string') {
        throw new AppError(400, 'CUERPO_INVALIDO', 'titulo debe ser texto.', [
          { campo: 'titulo', valor_recibido: dto.titulo },
        ]);
      }
      updateData.titulo = this.validateTitulo(dto.titulo);
      hasChanges = true;
    }

    if (dto.descripcion !== undefined) {
      if (typeof dto.descripcion !== 'string') {
        throw new AppError(400, 'CUERPO_INVALIDO', 'descripcion debe ser texto.', [
          { campo: 'descripcion', valor_recibido: dto.descripcion },
        ]);
      }
      updateData.descripcion = this.validateDescripcion(dto.descripcion);
      hasChanges = true;
    }

    if (dto.sabor_id !== undefined) {
      if (typeof dto.sabor_id !== 'number' || !Number.isInteger(dto.sabor_id) || dto.sabor_id < 1) {
        throw new AppError(400, 'CUERPO_INVALIDO', 'sabor_id debe ser un entero positivo.', [
          { campo: 'sabor_id', valor_recibido: dto.sabor_id },
        ]);
      }
      await this.validateSaborActivo(dto.sabor_id);
      updateData.sabor_id = dto.sabor_id;
      hasChanges = true;
    }

    if (dto.precio_base_porcion !== undefined) {
      if (typeof dto.precio_base_porcion !== 'number' || !Number.isFinite(dto.precio_base_porcion)) {
        throw new AppError(400, 'CUERPO_INVALIDO', 'precio_base_porcion debe ser numérico.', [
          { campo: 'precio_base_porcion', valor_recibido: dto.precio_base_porcion },
        ]);
      }
      updateData.precio_base_porcion = this.validatePrecio(dto.precio_base_porcion);
      hasChanges = true;
    }

    if (dto.porciones !== undefined) {
      if (typeof dto.porciones !== 'number' || !Number.isFinite(dto.porciones)) {
        throw new AppError(400, 'CUERPO_INVALIDO', 'porciones debe ser numérico.', [
          { campo: 'porciones', valor_recibido: dto.porciones },
        ]);
      }
      updateData.porciones = this.validatePorciones(dto.porciones);
      hasChanges = true;
    }

    if (updateData.precio_base_porcion !== undefined || updateData.porciones !== undefined) {
      const precioFinal =
        updateData.precio_base_porcion ?? Number(existente.precio_base_porcion);
      const porcionesFinal = updateData.porciones ?? existente.porciones;
      updateData.precio_total = Number((precioFinal * porcionesFinal).toFixed(2));
    }

    let oldImagenIdToDelete: number | null = null;
    if (dto.imagen_id !== undefined) {
      if (typeof dto.imagen_id !== 'number' || !Number.isInteger(dto.imagen_id) || dto.imagen_id < 1) {
        throw new AppError(400, 'CUERPO_INVALIDO', 'imagen_id debe ser un entero positivo.', [
          { campo: 'imagen_id', valor_recibido: dto.imagen_id },
        ]);
      }
      if (dto.imagen_id !== existente.imagen_id) {
        await this.validateImagenParaPublicacion(dto.imagen_id, repostera.id);
        updateData.imagen_id = dto.imagen_id;
        oldImagenIdToDelete = existente.imagen_id;
      }
      hasChanges = true;
    }

    if (!hasChanges) {
      throw new AppError(
        400,
        'CUERPO_INVALIDO',
        'Debe enviar al menos un campo válido para actualizar.'
      );
    }

    const actualizada = await this.publicacionesRepo.update(id, updateData);

    if (oldImagenIdToDelete !== null) {
      await this.imagenesService.eliminarImagen(oldImagenIdToDelete).catch(() => {});
    }

    return this.formatPublicacion(actualizada);
  }

  private async cambiarEstadoPublicacion(
    idParam: string,
    pasteleriaId: number,
    activa: boolean
  ) {
    const id = this.parseIdParam(idParam);
    const existente = await this.publicacionesRepo.findById(id);

    if (!existente || existente.pasteleria_id !== pasteleriaId) {
      throw new AppError(
        404,
        'PUBLICACION_NO_ENCONTRADA',
        `No se encontró la publicación ${id}.`,
        []
      );
    }

    if (existente.activa === activa) {
      const estadoDesc = activa ? 'activa' : 'despublicada';
      throw new AppError(
        409,
        'TRANSICION_INVALIDA',
        `La publicación ya se encuentra ${estadoDesc}.`,
        [{ activa }]
      );
    }

    const actualizada = await this.publicacionesRepo.setActiva(id, activa);
    return {
      id: actualizada.id,
      activa: actualizada.activa,
      fecha_actualizacion: this.formatIsoUtc(actualizada.fecha_actualizacion),
    };
  }

  async despublicar(idParam: string, pasteleriaId: number) {
    return this.cambiarEstadoPublicacion(idParam, pasteleriaId, false);
  }

  async publicar(idParam: string, pasteleriaId: number) {
    return this.cambiarEstadoPublicacion(idParam, pasteleriaId, true);
  }
}
