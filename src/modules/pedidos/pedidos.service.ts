import { EstadoPedido, PropositoImagen, Rol, TipoEntrega } from '@prisma/client';
import { pedidosEvents } from './pedidos.events';
import { IPedidosRepository } from './pedidos.repository';
import { ICatalogoRepository } from '../catalogo/catalogo.repository';
import { IPublicacionesRepository } from '../publicaciones/publicaciones.repository';
import { IImagenesRepository } from '../imagenes/imagenes.repository';
import { IPasteleriasRepository } from '../pastelerias/pastelerias.repository';
import {
  CreatePedidoDTO,
  DistribucionInputDTO,
  ItemPedidoInputDTO,
} from './pedidos.dto';
import { AppError } from '../../shared/errors/AppError';

export class PedidosService {
  constructor(
    private readonly pedidosRepo: IPedidosRepository,
    private readonly catalogoRepo: ICatalogoRepository,
    private readonly publicacionesRepo: IPublicacionesRepository,
    private readonly imagenesRepo: IImagenesRepository,
    private readonly pasteleriasRepo: IPasteleriasRepository
  ) {}

  private formatIsoUtc(date: Date): string {
    return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  private formatDireccionEntrega(dir: any) {
    if (!dir) {
      return null;
    }
    return {
      direccion: dir.direccion,
      referencias: dir.referencias ?? null,
      latitud: dir.latitud !== null && dir.latitud !== undefined ? Number(dir.latitud) : null,
      longitud: dir.longitud !== null && dir.longitud !== undefined ? Number(dir.longitud) : null,
    };
  }

  private validateCreatePayloadStructure(dto: CreatePedidoDTO): Date {
    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El cuerpo de la solicitud es inválido.');
    }

    if (
      typeof dto.pasteleria_id !== 'number' ||
      !Number.isInteger(dto.pasteleria_id) ||
      dto.pasteleria_id < 1
    ) {
      throw new AppError(
        400,
        'CUERPO_INVALIDO',
        'pasteleria_id es obligatorio y debe ser un entero positivo.',
        [{ campo: 'pasteleria_id', valor_recibido: dto.pasteleria_id ?? null }]
      );
    }

    if (!dto.fecha_entrega_esperada || typeof dto.fecha_entrega_esperada !== 'string') {
      throw new AppError(400, 'CUERPO_INVALIDO', 'fecha_entrega_esperada es obligatoria.', [
        { campo: 'fecha_entrega_esperada', valor_recibido: dto.fecha_entrega_esperada ?? null },
      ]);
    }

    const fechaEntrega = new Date(dto.fecha_entrega_esperada);
    if (isNaN(fechaEntrega.getTime())) {
      throw new AppError(
        400,
        'CUERPO_INVALIDO',
        'fecha_entrega_esperada debe ser una fecha ISO 8601 válida.',
        [{ campo: 'fecha_entrega_esperada', valor_recibido: dto.fecha_entrega_esperada }]
      );
    }

    if (
      dto.notas_entrega !== undefined &&
      dto.notas_entrega !== null &&
      typeof dto.notas_entrega !== 'string'
    ) {
      throw new AppError(400, 'CUERPO_INVALIDO', 'notas_entrega debe ser texto.', [
        { campo: 'notas_entrega', valor_recibido: dto.notas_entrega },
      ]);
    }

    if (dto.tipo_entrega !== undefined && typeof dto.tipo_entrega !== 'string') {
      throw new AppError(400, 'CUERPO_INVALIDO', 'tipo_entrega debe ser texto.', [
        { campo: 'tipo_entrega', valor_recibido: dto.tipo_entrega },
      ]);
    }

    if (dto.direccion_entrega !== undefined && dto.direccion_entrega !== null) {
      if (typeof dto.direccion_entrega !== 'object' || Array.isArray(dto.direccion_entrega)) {
        throw new AppError(400, 'CUERPO_INVALIDO', 'direccion_entrega debe ser un objeto.', [
          { campo: 'direccion_entrega', valor_recibido: dto.direccion_entrega },
        ]);
      }

      const dir = dto.direccion_entrega;
      if (dir.direccion !== undefined && dir.direccion !== null && typeof dir.direccion !== 'string') {
        throw new AppError(400, 'CUERPO_INVALIDO', 'direccion_entrega.direccion debe ser texto.', [
          { campo: 'direccion_entrega.direccion', valor_recibido: dir.direccion },
        ]);
      }
      if (
        dir.referencias !== undefined &&
        dir.referencias !== null &&
        typeof dir.referencias !== 'string'
      ) {
        throw new AppError(
          400,
          'CUERPO_INVALIDO',
          'direccion_entrega.referencias debe ser texto.',
          [{ campo: 'direccion_entrega.referencias', valor_recibido: dir.referencias }]
        );
      }
      if (
        dir.latitud !== undefined &&
        dir.latitud !== null &&
        (typeof dir.latitud !== 'number' || !Number.isFinite(dir.latitud))
      ) {
        throw new AppError(
          400,
          'CUERPO_INVALIDO',
          'direccion_entrega.latitud debe ser numérica.',
          [{ campo: 'direccion_entrega.latitud', valor_recibido: dir.latitud }]
        );
      }
      if (
        dir.longitud !== undefined &&
        dir.longitud !== null &&
        (typeof dir.longitud !== 'number' || !Number.isFinite(dir.longitud))
      ) {
        throw new AppError(
          400,
          'CUERPO_INVALIDO',
          'direccion_entrega.longitud debe ser numérica.',
          [{ campo: 'direccion_entrega.longitud', valor_recibido: dir.longitud }]
        );
      }
    }

    if (!Array.isArray(dto.items) || dto.items.length === 0) {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El pedido debe incluir al menos un item.', [
        { campo: 'items', valor_recibido: dto.items ?? null },
      ]);
    }

    for (let i = 0; i < dto.items.length; i++) {
      const it = dto.items[i];
      if (!it || typeof it !== 'object' || Array.isArray(it)) {
        throw new AppError(400, 'CUERPO_INVALIDO', `Estructura inválida en items[${i}].`, [
          { campo: `items[${i}]`, valor_recibido: it },
        ]);
      }

      const invalidBasicTypes =
        typeof it.pastel_catalogo_id !== 'number' ||
        typeof it.porciones_totales !== 'number' ||
        (it.relleno_id !== undefined && it.relleno_id !== null && typeof it.relleno_id !== 'number') ||
        (it.publicacion_id !== undefined &&
          it.publicacion_id !== null &&
          typeof it.publicacion_id !== 'number') ||
        (it.imagen_referencia_id !== undefined &&
          it.imagen_referencia_id !== null &&
          typeof it.imagen_referencia_id !== 'number') ||
        (it.color_primario !== undefined &&
          it.color_primario !== null &&
          typeof it.color_primario !== 'string') ||
        (it.color_secundario !== undefined &&
          it.color_secundario !== null &&
          typeof it.color_secundario !== 'string') ||
        (it.dedicatoria !== undefined &&
          it.dedicatoria !== null &&
          typeof it.dedicatoria !== 'string');

      if (invalidBasicTypes) {
        throw new AppError(
          400,
          'CUERPO_INVALIDO',
          `Estructura o tipos inválidos en items[${i}].`,
          [{ campo: `items[${i}]`, valor_recibido: it }]
        );
      }

      if (it.distribucion !== undefined && it.distribucion !== null) {
        if (!Array.isArray(it.distribucion)) {
          throw new AppError(
            400,
            'CUERPO_INVALIDO',
            `items[${i}].distribucion debe ser un arreglo.`,
            [{ campo: `items[${i}].distribucion`, valor_recibido: it.distribucion }]
          );
        }
        for (let j = 0; j < it.distribucion.length; j++) {
          const dist = it.distribucion[j];
          if (
            !dist ||
            typeof dist !== 'object' ||
            typeof dist.porciones_torta !== 'number' ||
            typeof dist.cantidad !== 'number'
          ) {
            throw new AppError(
              400,
              'CUERPO_INVALIDO',
              `Estructura inválida en items[${i}].distribucion[${j}].`,
              [{ campo: `items[${i}].distribucion[${j}]`, valor_recibido: dist }]
            );
          }
        }
      }
    }

    if (dto.metodo_pago !== undefined && dto.metodo_pago !== 'EFECTIVO_FISICO') {
      throw new AppError(
        422,
        'METODO_PAGO_NO_SOPORTADO',
        'El único método de pago soportado es EFECTIVO_FISICO.',
        [{ campo: 'metodo_pago', valor_recibido: dto.metodo_pago }]
      );
    }

    return fechaEntrega;
  }

  private async procesarItemPedido(
    item: ItemPedidoInputDTO,
    index: number,
    clienteId: number,
    pasteleriaId: number,
    imagenesUsadasEnPedido: Set<number>
  ) {
    // 2. Pastel activo y existente
    const pastel = await this.catalogoRepo.findPastelById(item.pastel_catalogo_id);
    if (!pastel) {
      throw new AppError(
        422,
        'PASTEL_NO_ENCONTRADO',
        `El pastel con id ${item.pastel_catalogo_id} no existe.`,
        [{ campo: `items[${index}].pastel_catalogo_id`, valor_recibido: item.pastel_catalogo_id }]
      );
    }
    if (!pastel.activo) {
      throw new AppError(
        422,
        'PASTEL_INACTIVO',
        `El pastel '${pastel.nombre}' no se encuentra activo.`,
        [{ campo: `items[${index}].pastel_catalogo_id`, valor_recibido: item.pastel_catalogo_id }]
      );
    }

    // 3. Origen del item (publicacion_id o imagen_referencia_id)
    const tienePublicacion =
      item.publicacion_id !== undefined && item.publicacion_id !== null;
    const tieneImagenRef =
      item.imagen_referencia_id !== undefined && item.imagen_referencia_id !== null;

    if (tienePublicacion && tieneImagenRef) {
      throw new AppError(
        422,
        'ORIGEN_ITEM_INVALIDO',
        'Un item no puede incluir publicacion_id e imagen_referencia_id al mismo tiempo.',
        [{ campo: `items[${index}]` }]
      );
    }

    let precioPublicacion: number | null = null;

    if (tienePublicacion) {
      const publicacion = await this.publicacionesRepo.findById(item.publicacion_id!);
      if (!publicacion || !publicacion.activa) {
        throw new AppError(
          422,
          'PUBLICACION_NO_DISPONIBLE',
          `La publicación con id ${item.publicacion_id} no existe o no está disponible.`,
          [{ campo: `items[${index}].publicacion_id`, valor_recibido: item.publicacion_id }]
        );
      }
      if (publicacion.pasteleria_id !== pasteleriaId) {
        throw new AppError(
          422,
          'ITEM_DE_OTRA_PASTELERIA',
          `La publicación con id ${item.publicacion_id} pertenece a otra pastelería.`,
          [
            {
              campo: `items[${index}].publicacion_id`,
              valor_recibido: item.publicacion_id,
              pasteleria_id: pasteleriaId,
            },
          ]
        );
      }
      precioPublicacion = Number(publicacion.precio_base_porcion);
    }

    if (tieneImagenRef) {
      const imgId = item.imagen_referencia_id!;
      if (imagenesUsadasEnPedido.has(imgId)) {
        throw new AppError(
          422,
          'IMAGEN_NO_VALIDA',
          'La imagen de referencia no puede repetirse en múltiples items.',
          [{ campo: `items[${index}].imagen_referencia_id`, valor_recibido: imgId }]
        );
      }

      const imagen = await this.imagenesRepo.findByIdWithRelations(imgId);
      if (
        !imagen ||
        imagen.usuario_id !== clienteId ||
        imagen.proposito !== PropositoImagen.REFERENCIA_PEDIDO ||
        imagen.item_pedido !== null ||
        imagen.publicacion !== null
      ) {
        throw new AppError(
          422,
          'IMAGEN_NO_VALIDA',
          'La imagen de referencia no existe, no te pertenece, no es de referencia o ya está en uso.',
          [{ campo: `items[${index}].imagen_referencia_id`, valor_recibido: imgId }]
        );
      }
      imagenesUsadasEnPedido.add(imgId);
    }

    // 4. Regla de relleno
    const tieneRelleno = item.relleno_id !== undefined && item.relleno_id !== null;
    if (!pastel.permite_relleno && tieneRelleno) {
      throw new AppError(
        422,
        'RELLENO_NO_PERMITIDO',
        `El pastel '${pastel.nombre}' no admite relleno.`,
        [{ campo: `items[${index}].relleno_id`, valor_recibido: item.relleno_id }]
      );
    }
    if (pastel.permite_relleno && !tieneRelleno) {
      throw new AppError(
        422,
        'RELLENO_REQUERIDO',
        `El pastel '${pastel.nombre}' requiere un relleno.`,
        [{ campo: `items[${index}].relleno_id`, valor_recibido: null }]
      );
    }

    if (tieneRelleno) {
      const relleno = await this.catalogoRepo.findRellenoById(item.relleno_id!);
      if (!relleno) {
        throw new AppError(
          422,
          'RELLENO_NO_ENCONTRADO',
          `El relleno con id ${item.relleno_id} no existe.`,
          [{ campo: `items[${index}].relleno_id`, valor_recibido: item.relleno_id }]
        );
      }
      if (!relleno.activo) {
        throw new AppError(
          422,
          'RELLENO_INACTIVO',
          `El relleno '${relleno.nombre}' está inactivo.`,
          [{ campo: `items[${index}].relleno_id`, valor_recibido: item.relleno_id }]
        );
      }
    }

    // 5. Regla de porciones (múltiplo de 10 entre 10 y 100)
    if (
      !Number.isInteger(item.porciones_totales) ||
      item.porciones_totales < 10 ||
      item.porciones_totales > 100 ||
      item.porciones_totales % 10 !== 0
    ) {
      throw new AppError(
        422,
        'PORCIONES_INVALIDAS',
        'porciones_totales debe ser múltiplo de 10 entre 10 y 100.',
        [{ campo: `items[${index}].porciones_totales`, valor_recibido: item.porciones_totales }]
      );
    }

    // 6. Regla de distribución
    let distribucionEfectiva: DistribucionInputDTO[] = [];

    if (item.porciones_totales < 50) {
      distribucionEfectiva = [{ porciones_torta: item.porciones_totales, cantidad: 1 }];
    } else if (!item.distribucion || item.distribucion.length === 0) {
      distribucionEfectiva = [{ porciones_torta: item.porciones_totales, cantidad: 1 }];
    } else {
      let sumaPorciones = 0;
      for (let j = 0; j < item.distribucion.length; j++) {
        const dist = item.distribucion[j];
        if (
          !Number.isInteger(dist.porciones_torta) ||
          dist.porciones_torta <= 0 ||
          dist.porciones_torta % 10 !== 0
        ) {
          throw new AppError(
            422,
            'PORCIONES_TORTA_INVALIDAS',
            'Cada porciones_torta debe ser múltiplo de 10.',
            [
              {
                campo: `items[${index}].distribucion[${j}].porciones_torta`,
                valor_recibido: dist.porciones_torta,
              },
            ]
          );
        }
        if (!Number.isInteger(dist.cantidad) || dist.cantidad < 1) {
          throw new AppError(
            422,
            'PORCIONES_TORTA_INVALIDAS',
            'La cantidad de tortas debe ser al menos 1.',
            [{ campo: `items[${index}].distribucion[${j}].cantidad`, valor_recibido: dist.cantidad }]
          );
        }
        sumaPorciones += dist.porciones_torta * dist.cantidad;
      }

      if (sumaPorciones !== item.porciones_totales) {
        throw new AppError(
          422,
          'DISTRIBUCION_INVALIDA',
          `La suma de (porciones_torta × cantidad) es ${sumaPorciones} y debe ser igual a porciones_totales (${item.porciones_totales}).`,
          [
            {
              campo: `items[${index}].distribucion`,
              suma_calculada: sumaPorciones,
              porciones_totales: item.porciones_totales,
            },
          ]
        );
      }
      distribucionEfectiva = item.distribucion;
    }

    // 7. Regla de colores
    const colorPrimario =
      typeof item.color_primario === 'string' && item.color_primario.trim().length > 0
        ? item.color_primario.trim()
        : null;
    const colorSecundario =
      typeof item.color_secundario === 'string' && item.color_secundario.trim().length > 0
        ? item.color_secundario.trim()
        : null;

    if (!tienePublicacion && !tieneImagenRef && (!colorPrimario || !colorSecundario)) {
      throw new AppError(
        422,
        'COLOR_REQUERIDO',
        'color_primario y color_secundario son obligatorios cuando no hay publicación ni imagen de referencia.',
        [
          {
            campo: !colorPrimario
              ? `items[${index}].color_primario`
              : `items[${index}].color_secundario`,
            valor_recibido: null,
          },
        ]
      );
    }

    const precioUnitario = tieneImagenRef
      ? null
      : precioPublicacion !== null
        ? precioPublicacion
        : Number(pastel.precio_base_porcion);

    return {
      pastel_catalogo_id: item.pastel_catalogo_id,
      relleno_id: tieneRelleno ? item.relleno_id! : null,
      publicacion_id: tienePublicacion ? item.publicacion_id! : null,
      imagen_referencia_id: tieneImagenRef ? item.imagen_referencia_id! : null,
      porciones_totales: item.porciones_totales,
      color_primario: colorPrimario,
      color_secundario: colorSecundario,
      dedicatoria: item.dedicatoria ?? null,
      precio_unitario: precioUnitario,
      distribucion: distribucionEfectiva,
    };
  }

  private validateFechaEntrega(
    fechaEntrega: Date,
    fechaEntregaRaw: string,
    ahora: Date
  ): void {
    const minimoPermitidoMs = ahora.getTime() + 48 * 60 * 60 * 1000;
    const minimoPermitidoDate = new Date(minimoPermitidoMs);

    if (fechaEntrega.getTime() < minimoPermitidoMs) {
      throw new AppError(
        422,
        'FECHA_ENTREGA_INVALIDA',
        'La fecha de entrega debe ser al menos 48 horas posterior a la creación del pedido.',
        [
          {
            campo: 'fecha_entrega_esperada',
            valor_recibido: fechaEntregaRaw,
            minimo_permitido: this.formatIsoUtc(minimoPermitidoDate),
          },
        ]
      );
    }
  }

  private validateDedicatorias(items: ItemPedidoInputDTO[]): void {
    for (let i = 0; i < items.length; i++) {
      const dedicatoria = items[i].dedicatoria;
      if (dedicatoria && dedicatoria.length > 50) {
        throw new AppError(
          422,
          'DEDICATORIA_MUY_LARGA',
          'La dedicatoria no puede exceder 50 caracteres.',
          [
            {
              campo: `items[${i}].dedicatoria`,
              longitud: dedicatoria.length,
              maximo: 50,
            },
          ]
        );
      }
    }
  }

  private validateEntregaDomicilio(dto: CreatePedidoDTO): {
    tipoEntrega: TipoEntrega;
    direccionEntrega: {
      direccion: string;
      referencias: string | null;
      latitud: number | null;
      longitud: number | null;
    } | null;
  } {
    const tipoEntregaRaw = dto.tipo_entrega ?? TipoEntrega.RECOGER_EN_LOCAL;
    const tiposValidos = Object.values(TipoEntrega);

    if (!tiposValidos.includes(tipoEntregaRaw as TipoEntrega)) {
      throw new AppError(
        422,
        'TIPO_ENTREGA_INVALIDO',
        `El tipo de entrega '${tipoEntregaRaw}' no es válido. Use RECOGER_EN_LOCAL o DOMICILIO.`,
        [{ campo: 'tipo_entrega', valor_recibido: tipoEntregaRaw }]
      );
    }

    const tipoEntrega = tipoEntregaRaw as TipoEntrega;
    const tieneDireccion = dto.direccion_entrega !== undefined && dto.direccion_entrega !== null;

    if (tipoEntrega === TipoEntrega.RECOGER_EN_LOCAL) {
      if (tieneDireccion) {
        throw new AppError(
          422,
          'DIRECCION_NO_PERMITIDA',
          'Un pedido para recoger en local no debe incluir direccion_entrega.',
          [{ campo: 'direccion_entrega' }]
        );
      }
      return { tipoEntrega, direccionEntrega: null };
    }

    // tipoEntrega === TipoEntrega.DOMICILIO
    if (!tieneDireccion || !dto.direccion_entrega?.direccion?.trim()) {
      throw new AppError(
        422,
        'DIRECCION_REQUERIDA',
        'Un pedido a domicilio requiere direccion_entrega.',
        [{ campo: 'direccion_entrega', valor_recibido: dto.direccion_entrega ?? null }]
      );
    }

    const dir = dto.direccion_entrega;
    const direccionTrim = dir.direccion.trim();

    if (direccionTrim.length > 200) {
      throw new AppError(
        400,
        'CUERPO_INVALIDO',
        'direccion_entrega.direccion no puede exceder 200 caracteres.',
        [{ campo: 'direccion_entrega.direccion', longitud: direccionTrim.length, maximo: 200 }]
      );
    }

    let referenciasTrim: string | null = null;
    if (dir.referencias !== undefined && dir.referencias !== null) {
      referenciasTrim = dir.referencias.trim();
      if (referenciasTrim.length > 200) {
        throw new AppError(
          400,
          'CUERPO_INVALIDO',
          'direccion_entrega.referencias no puede exceder 200 caracteres.',
          [{ campo: 'direccion_entrega.referencias', longitud: referenciasTrim.length, maximo: 200 }]
        );
      }
      if (referenciasTrim.length === 0) {
        referenciasTrim = null;
      }
    }

    const hasLat = dir.latitud !== undefined && dir.latitud !== null;
    const hasLng = dir.longitud !== undefined && dir.longitud !== null;

    if (hasLat !== hasLng) {
      throw new AppError(
        422,
        'UBICACION_INVALIDA',
        'latitud y longitud deben enviarse juntas.',
        [
          {
            campo: 'direccion_entrega',
            latitud: dir.latitud ?? null,
            longitud: dir.longitud ?? null,
          },
        ]
      );
    }

    let latitud: number | null = null;
    let longitud: number | null = null;

    if (hasLat && hasLng) {
      latitud = dir.latitud!;
      longitud = dir.longitud!;
      if (latitud < -90 || latitud > 90 || longitud < -180 || longitud > 180) {
        throw new AppError(
          422,
          'UBICACION_INVALIDA',
          'latitud debe estar entre -90 y 90, y longitud entre -180 y 180.',
          [{ campo: 'direccion_entrega', latitud, longitud }]
        );
      }
    }

    return {
      tipoEntrega,
      direccionEntrega: {
        direccion: direccionTrim,
        referencias: referenciasTrim,
        latitud,
        longitud,
      },
    };
  }

  async crearPedido(clienteId: number, dto: CreatePedidoDTO) {
    // 1. Validación estructural (400) y método de pago
    const fechaEntrega = this.validateCreatePayloadStructure(dto);

    // 2. Pastelería activa y existente (422)
    const pasteleria = await this.pasteleriasRepo.findById(dto.pasteleria_id);
    if (!pasteleria || !pasteleria.activa) {
      throw new AppError(
        422,
        'PASTELERIA_NO_DISPONIBLE',
        `La pastelería con id ${dto.pasteleria_id} no existe o no está disponible.`,
        [{ campo: 'pasteleria_id', valor_recibido: dto.pasteleria_id }]
      );
    }

    const ahora = new Date();
    const itemsProcesados = [];
    const imagenesUsadasEnPedido = new Set<number>();
    let tienePrecioPendiente = false;
    let sumaTotal = 0;

    // 3-8. Reglas por item en el orden del contrato
    for (let i = 0; i < dto.items.length; i++) {
      const procesado = await this.procesarItemPedido(
        dto.items[i],
        i,
        clienteId,
        dto.pasteleria_id,
        imagenesUsadasEnPedido
      );
      if (procesado.precio_unitario === null) {
        tienePrecioPendiente = true;
      } else {
        sumaTotal += procesado.precio_unitario * procesado.porciones_totales;
      }
      itemsProcesados.push(procesado);
    }

    // 9. Regla de fecha (al menos 48 horas posterior a creación)
    this.validateFechaEntrega(fechaEntrega, dto.fecha_entrega_esperada, ahora);

    // 10. Regla de dedicatoria (máximo 50 caracteres)
    this.validateDedicatorias(dto.items);

    // 11. Regla de entrega a domicilio
    const { tipoEntrega, direccionEntrega } = this.validateEntregaDomicilio(dto);

    const esDomicilio = tipoEntrega === TipoEntrega.DOMICILIO;
    const requiereCotizacion = tienePrecioPendiente || esDomicilio;

    const estadoInicial = requiereCotizacion
      ? EstadoPedido.PENDIENTE_PRECIO
      : EstadoPedido.ORDENADO;
    const totalEstimado = requiereCotizacion ? null : Number(sumaTotal.toFixed(2));

    const pedidoCreado = await this.pedidosRepo.create({
      cliente_id: clienteId,
      pasteleria_id: dto.pasteleria_id,
      fecha_creacion: ahora,
      fecha_entrega_esperada: fechaEntrega,
      estado: estadoInicial,
      total_estimado: totalEstimado,
      tipo_entrega: tipoEntrega,
      direccion_entrega: direccionEntrega,
      notas_entrega: dto.notas_entrega ?? null,
      items: itemsProcesados,
    });

    pedidosEvents.emit('pedido.creado', {
      pedidoId: pedidoCreado.id,
      pasteleriaId: pedidoCreado.pasteleria_id,
      estado: pedidoCreado.estado,
      tipoEntrega: pedidoCreado.tipo_entrega,
      tieneImagenReferencia: tienePrecioPendiente,
    });

    return {
      id: pedidoCreado.id,
      cliente_id: pedidoCreado.cliente_id,
      pasteleria: {
        id: pedidoCreado.pasteleria.id,
        nombre: pedidoCreado.pasteleria.nombre,
      },
      fecha_creacion: this.formatIsoUtc(pedidoCreado.fecha_creacion),
      fecha_entrega_esperada: this.formatIsoUtc(pedidoCreado.fecha_entrega_esperada),
      estado: pedidoCreado.estado,
      total_estimado:
        pedidoCreado.total_estimado !== null ? Number(pedidoCreado.total_estimado) : null,
      metodo_pago: pedidoCreado.metodo_pago,
      tipo_entrega: pedidoCreado.tipo_entrega,
      direccion_entrega: this.formatDireccionEntrega(pedidoCreado.direccion_entrega),
      notas_entrega: pedidoCreado.notas_entrega,
      notas_cotizacion: pedidoCreado.notas_cotizacion,
      items: pedidoCreado.items.map((it: any) => ({
        id: it.id,
        pedido_id: it.pedido_id,
        pastel_catalogo_id: it.pastel_catalogo_id,
        publicacion_id: it.publicacion_id,
        imagen_referencia_id: it.imagen_referencia_id,
        imagen_referencia_url: it.imagen_referencia_id
          ? `/api/v1/imagenes/${it.imagen_referencia_id}`
          : null,
        relleno_id: it.relleno_id,
        porciones_totales: it.porciones_totales,
        color_primario: it.color_primario,
        color_secundario: it.color_secundario,
        dedicatoria: it.dedicatoria,
        precio_unitario: it.precio_unitario !== null ? Number(it.precio_unitario) : null,
        distribucion: it.distribucion.map((d: any) => ({
          id: d.id,
          item_pedido_id: d.item_pedido_id,
          porciones_torta: d.porciones_torta,
          cantidad: d.cantidad,
        })),
      })),
    };
  }

  async listarPedidos(
    user: { id: number; rol: Rol; pasteleria_id?: number },
    query: Record<string, any>
  ) {
    const estadosValidos = Object.values(EstadoPedido);
    if (query.estado !== undefined && !estadosValidos.includes(query.estado)) {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        `El valor '${query.estado}' no es un estado válido.`,
        [{ campo: 'estado', valor_recibido: query.estado }]
      );
    }

    const tiposEntregaValidos = Object.values(TipoEntrega);
    if (query.tipo_entrega !== undefined && !tiposEntregaValidos.includes(query.tipo_entrega)) {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        `El valor '${query.tipo_entrega}' no es un tipo_entrega válido.`,
        [{ campo: 'tipo_entrega', valor_recibido: query.tipo_entrega }]
      );
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (query.fecha_desde !== undefined) {
      if (!dateRegex.test(query.fecha_desde) || isNaN(Date.parse(query.fecha_desde))) {
        throw new AppError(400, 'PARAMETRO_INVALIDO', 'fecha_desde debe tener formato YYYY-MM-DD.', [
          { campo: 'fecha_desde', valor_recibido: query.fecha_desde },
        ]);
      }
    }

    if (query.fecha_hasta !== undefined) {
      if (!dateRegex.test(query.fecha_hasta) || isNaN(Date.parse(query.fecha_hasta))) {
        throw new AppError(400, 'PARAMETRO_INVALIDO', 'fecha_hasta debe tener formato YYYY-MM-DD.', [
          { campo: 'fecha_hasta', valor_recibido: query.fecha_hasta },
        ]);
      }
    }

    if (query.fecha_desde && query.fecha_hasta && query.fecha_desde > query.fecha_hasta) {
      throw new AppError(
        400,
        'PARAMETRO_INVALIDO',
        'fecha_desde no puede ser mayor que fecha_hasta.',
        [{ campo: 'fecha_desde', valor_recibido: query.fecha_desde }]
      );
    }

    const campoFecha = query.campo_fecha ?? 'creacion';
    if (!['creacion', 'entrega'].includes(campoFecha)) {
      throw new AppError(400, 'PARAMETRO_INVALIDO', "campo_fecha debe ser 'creacion' o 'entrega'.", [
        { campo: 'campo_fecha', valor_recibido: query.campo_fecha },
      ]);
    }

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

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new AppError(400, 'PARAMETRO_INVALIDO', 'El parámetro limit debe estar entre 1 y 100.', [
        { campo: 'limit', valor_recibido: query.limit },
      ]);
    }

    let clienteIdFiltro: number | undefined;
    let pasteleriaIdFiltro: number | undefined;

    if (user.rol === Rol.CLIENTE) {
      clienteIdFiltro = user.id; // Ignora cliente_id del query si es CLIENTE
      if (query.pasteleria_id !== undefined) {
        pasteleriaIdFiltro = Number(query.pasteleria_id);
        if (!Number.isInteger(pasteleriaIdFiltro) || pasteleriaIdFiltro < 1) {
          throw new AppError(
            400,
            'PARAMETRO_INVALIDO',
            'pasteleria_id debe ser un número entero válido.',
            [{ campo: 'pasteleria_id', valor_recibido: query.pasteleria_id }]
          );
        }
      }
    } else {
      // REPOSTERA: siempre acotado a su pastelería (ignora pasteleria_id del query)
      pasteleriaIdFiltro = user.pasteleria_id;
      if (query.cliente_id !== undefined) {
        clienteIdFiltro = Number(query.cliente_id);
        if (!Number.isInteger(clienteIdFiltro) || clienteIdFiltro < 1) {
          throw new AppError(
            400,
            'PARAMETRO_INVALIDO',
            'cliente_id debe ser un número entero válido.',
            [{ campo: 'cliente_id', valor_recibido: query.cliente_id }]
          );
        }
      }
    }

    const { pedidos, total } = await this.pedidosRepo.findManyPaginated({
      estado: query.estado,
      tipo_entrega: query.tipo_entrega,
      pasteleria_id: pasteleriaIdFiltro,
      fecha_desde: query.fecha_desde,
      fecha_hasta: query.fecha_hasta,
      campo_fecha: campoFecha,
      cliente_id: clienteIdFiltro,
      page,
      limit,
    });

    return {
      data: pedidos.map((p) => ({
        id: p.id,
        cliente_id: p.cliente_id,
        pasteleria: {
          id: p.pasteleria.id,
          nombre: p.pasteleria.nombre,
        },
        fecha_creacion: this.formatIsoUtc(p.fecha_creacion),
        fecha_entrega_esperada: this.formatIsoUtc(p.fecha_entrega_esperada),
        estado: p.estado,
        total_estimado: p.total_estimado !== null ? Number(p.total_estimado) : null,
        metodo_pago: p.metodo_pago,
        tipo_entrega: p.tipo_entrega,
        notas_entrega: p.notas_entrega,
        total_items: p._count.items,
      })),
      paginacion: {
        page,
        limit,
        total_registros: total,
        total_paginas: Math.ceil(total / limit) || 1,
      },
    };
  }

  private parsePedidoId(pedidoIdParam: string): number {
    const id = Number(pedidoIdParam);
    if (!Number.isInteger(id) || id < 1) {
      throw new AppError(400, 'PARAMETRO_INVALIDO', 'El id del pedido debe ser numérico.', [
        { campo: 'id', valor_recibido: pedidoIdParam },
      ]);
    }
    return id;
  }

  async obtenerPedidoPorId(
    pedidoIdParam: string,
    user: { id: number; rol: Rol; pasteleria_id?: number }
  ) {
    const id = this.parsePedidoId(pedidoIdParam);

    const pedido = await this.pedidosRepo.findByIdWithDetails(id);

    // Si no existe, pertenece a otro cliente o a otra pastelería, retorna 404 para no revelar existencia
    if (
      !pedido ||
      (user.rol === Rol.CLIENTE && pedido.cliente_id !== user.id) ||
      (user.rol === Rol.REPOSTERA && pedido.pasteleria_id !== user.pasteleria_id)
    ) {
      throw new AppError(404, 'PEDIDO_NO_ENCONTRADO', `No se encontró el pedido ${id}.`, []);
    }

    return {
      id: pedido.id,
      cliente_id: pedido.cliente_id,
      cliente: {
        id: pedido.cliente.id,
        nombre: pedido.cliente.nombre,
        telefono: pedido.cliente.telefono,
      },
      pasteleria: {
        id: pedido.pasteleria.id,
        nombre: pedido.pasteleria.nombre,
      },
      fecha_creacion: this.formatIsoUtc(pedido.fecha_creacion),
      fecha_entrega_esperada: this.formatIsoUtc(pedido.fecha_entrega_esperada),
      estado: pedido.estado,
      total_estimado: pedido.total_estimado !== null ? Number(pedido.total_estimado) : null,
      metodo_pago: pedido.metodo_pago,
      tipo_entrega: pedido.tipo_entrega,
      direccion_entrega: this.formatDireccionEntrega(pedido.direccion_entrega),
      notas_entrega: pedido.notas_entrega,
      notas_cotizacion: pedido.notas_cotizacion,
      items: pedido.items.map((it: any) => ({
        id: it.id,
        pedido_id: it.pedido_id,
        pastel_catalogo_id: it.pastel_catalogo_id,
        pastel_nombre: it.pastel.nombre,
        publicacion_id: it.publicacion_id,
        publicacion_titulo: it.publicacion ? it.publicacion.titulo : null,
        imagen_referencia_id: it.imagen_referencia_id,
        imagen_referencia_url: it.imagen_referencia_id
          ? `/api/v1/imagenes/${it.imagen_referencia_id}`
          : null,
        relleno_id: it.relleno_id,
        relleno_nombre: it.relleno ? it.relleno.nombre : null,
        porciones_totales: it.porciones_totales,
        color_primario: it.color_primario,
        color_secundario: it.color_secundario,
        dedicatoria: it.dedicatoria,
        precio_unitario: it.precio_unitario !== null ? Number(it.precio_unitario) : null,
        distribucion: it.distribucion.map((d: any) => ({
          id: d.id,
          item_pedido_id: d.item_pedido_id,
          porciones_torta: d.porciones_torta,
          cantidad: d.cantidad,
        })),
      })),
    };
  }

  private obtenerEstadosPermitidos(estadoActual: EstadoPedido): EstadoPedido[] {
    switch (estadoActual) {
      case EstadoPedido.PENDIENTE_PRECIO:
        return [EstadoPedido.COTIZADO, EstadoPedido.CANCELADO];
      case EstadoPedido.COTIZADO:
        return [EstadoPedido.COTIZADO, EstadoPedido.ORDENADO, EstadoPedido.CANCELADO];
      case EstadoPedido.ORDENADO:
        return [EstadoPedido.PAGADO, EstadoPedido.CANCELADO];
      case EstadoPedido.PAGADO:
        return [EstadoPedido.ENTREGADO, EstadoPedido.CANCELADO];
      default:
        return [];
    }
  }

  async cotizarPedido(
    pedidoIdParam: string,
    pasteleriaId: number,
    body: { precio_final?: unknown; notas_cotizacion?: unknown }
  ) {
    const id = this.parsePedidoId(pedidoIdParam);

    const pedido = await this.pedidosRepo.findByIdWithDetails(id);
    if (!pedido || pedido.pasteleria_id !== pasteleriaId) {
      throw new AppError(404, 'PEDIDO_NO_ENCONTRADO', `No se encontró el pedido ${id}.`, []);
    }

    if (
      pedido.estado !== EstadoPedido.PENDIENTE_PRECIO &&
      pedido.estado !== EstadoPedido.COTIZADO
    ) {
      throw new AppError(
        409,
        'TRANSICION_INVALIDA',
        `No se puede pasar de ${pedido.estado} a COTIZADO.`,
        [
          {
            estado_actual: pedido.estado,
            estados_permitidos: this.obtenerEstadosPermitidos(pedido.estado),
          },
        ]
      );
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El cuerpo de la solicitud es inválido.');
    }

    if (typeof body.precio_final !== 'number' || !Number.isFinite(body.precio_final)) {
      throw new AppError(
        400,
        'CUERPO_INVALIDO',
        'precio_final es obligatorio y debe ser numérico.',
        [{ campo: 'precio_final', valor_recibido: body.precio_final ?? null }]
      );
    }

    if (
      body.notas_cotizacion !== undefined &&
      body.notas_cotizacion !== null &&
      typeof body.notas_cotizacion !== 'string'
    ) {
      throw new AppError(
        400,
        'CUERPO_INVALIDO',
        'notas_cotizacion debe ser texto.',
        [{ campo: 'notas_cotizacion', valor_recibido: body.notas_cotizacion }]
      );
    }

    const hasMaxTwoDecimals =
      Math.abs(body.precio_final * 100 - Math.round(body.precio_final * 100)) < 1e-6;
    if (body.precio_final <= 0 || !hasMaxTwoDecimals) {
      throw new AppError(
        422,
        'PRECIO_INVALIDO',
        'precio_final debe ser mayor a 0 con máximo 2 decimales.',
        [{ campo: 'precio_final', valor_recibido: body.precio_final }]
      );
    }

    let notasCotizacion: string | null = null;
    if (typeof body.notas_cotizacion === 'string') {
      const trimmed = body.notas_cotizacion.trim();
      if (trimmed.length > 300) {
        throw new AppError(
          422,
          'NOTAS_COTIZACION_MUY_LARGAS',
          'Las notas de cotización no pueden exceder 300 caracteres.',
          [{ campo: 'notas_cotizacion', longitud: trimmed.length, maximo: 300 }]
        );
      }
      notasCotizacion = trimmed.length > 0 ? trimmed : null;
    }

    const precioFinal = Number(body.precio_final.toFixed(2));
    const fechaCotizacion = new Date();
    const actualizado = await this.pedidosRepo.registrarCotizacion(
      id,
      precioFinal,
      notasCotizacion,
      fechaCotizacion
    );

    pedidosEvents.emit('pedido.cotizado', {
      pedidoId: actualizado.id,
      clienteId: actualizado.cliente_id,
      totalEstimado: Number(actualizado.total_estimado), // Number(): si Prisma lo devuelve como Decimal
    });

    return {
      id: actualizado.id,
      estado: actualizado.estado,
      total_estimado: Number(actualizado.total_estimado),
      notas_cotizacion: actualizado.notas_cotizacion,
      fecha_cotizacion: this.formatIsoUtc(actualizado.fecha_cotizacion!),
    };
  }

  async aceptarCotizacion(
    pedidoIdParam: string,
    user: { id: number; rol: Rol },
    body: { total_aceptado?: unknown }
  ) {
    const id = this.parsePedidoId(pedidoIdParam);

    const pedido = await this.pedidosRepo.findByIdWithDetails(id);
    if (!pedido || pedido.cliente_id !== user.id) {
      throw new AppError(404, 'PEDIDO_NO_ENCONTRADO', `No se encontró el pedido ${id}.`, []);
    }

    if (pedido.estado !== EstadoPedido.COTIZADO) {
      throw new AppError(
        409,
        'TRANSICION_INVALIDA',
        `No se puede pasar de ${pedido.estado} a ORDENADO.`,
        [
          {
            estado_actual: pedido.estado,
            estados_permitidos: this.obtenerEstadosPermitidos(pedido.estado),
          },
        ]
      );
    }

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      typeof body.total_aceptado !== 'number' ||
      !Number.isFinite(body.total_aceptado)
    ) {
      throw new AppError(
        400,
        'CUERPO_INVALIDO',
        'total_aceptado es obligatorio y debe ser numérico.',
        [{ campo: 'total_aceptado', valor_recibido: body?.total_aceptado ?? null }]
      );
    }

    const totalVigente = Number(pedido.total_estimado);
    if (body.total_aceptado !== totalVigente) {
      throw new AppError(
        409,
        'COTIZACION_CAMBIADA',
        'El precio cambió. Revisa la nueva cotización.',
        [
          {
            campo: 'total_aceptado',
            valor_recibido: body.total_aceptado,
            total_vigente: totalVigente,
          },
        ]
      );
    }

    const fechaAceptacion = new Date();
    const actualizado = await this.pedidosRepo.aceptarCotizacion(id);

    pedidosEvents.emit('pedido.cotizacion_aceptada', {
      pedidoId: actualizado.id,
      pasteleriaId: actualizado.pasteleria_id,
    });

    return {
      id: actualizado.id,
      estado: actualizado.estado,
      total_estimado: Number(actualizado.total_estimado),
      fecha_aceptacion: this.formatIsoUtc(fechaAceptacion),
    };
  }

  async pagarPedido(
    pedidoIdParam: string,
    pasteleriaId: number,
    body: { monto_recibido?: any }
  ) {
    const id = this.parsePedidoId(pedidoIdParam);

    const pedido = await this.pedidosRepo.findByIdWithDetails(id);
    if (!pedido || pedido.pasteleria_id !== pasteleriaId) {
      throw new AppError(404, 'PEDIDO_NO_ENCONTRADO', `No se encontró el pedido ${id}.`, []);
    }

    if (pedido.estado !== EstadoPedido.ORDENADO) {
      throw new AppError(
        409,
        'TRANSICION_INVALIDA',
        `No se puede pasar de ${pedido.estado} a PAGADO.`,
        [
          {
            estado_actual: pedido.estado,
            estados_permitidos: this.obtenerEstadosPermitidos(pedido.estado),
          },
        ]
      );
    }

    const totalEstimado = Number(pedido.total_estimado);
    let montoRecibido = totalEstimado;

    if (body && body.monto_recibido !== undefined) {
      if (typeof body.monto_recibido !== 'number' || !Number.isFinite(body.monto_recibido)) {
        throw new AppError(400, 'CUERPO_INVALIDO', 'monto_recibido debe ser numérico.', [
          { campo: 'monto_recibido', valor_recibido: body.monto_recibido },
        ]);
      }
      if (body.monto_recibido < totalEstimado) {
        throw new AppError(
          422,
          'MONTO_INSUFICIENTE',
          `El monto recibido (${body.monto_recibido}) es menor al total estimado (${totalEstimado}).`,
          [{ campo: 'monto_recibido', valor_recibido: body.monto_recibido, total_estimado: totalEstimado }]
        );
      }
      montoRecibido = body.monto_recibido;
    }

    const fechaPago = new Date();
    const actualizado = await this.pedidosRepo.registrarPago(id, montoRecibido, fechaPago);

    return {
      id: actualizado.id,
      estado: actualizado.estado,
      metodo_pago: actualizado.metodo_pago,
      total_estimado: Number(actualizado.total_estimado),
      fecha_pago: this.formatIsoUtc(actualizado.fecha_pago!),
      monto_recibido: Number(actualizado.monto_recibido),
    };
  }

  async entregarPedido(pedidoIdParam: string, pasteleriaId: number) {
    const id = this.parsePedidoId(pedidoIdParam);

    const pedido = await this.pedidosRepo.findByIdWithDetails(id);
    if (!pedido || pedido.pasteleria_id !== pasteleriaId) {
      throw new AppError(404, 'PEDIDO_NO_ENCONTRADO', `No se encontró el pedido ${id}.`, []);
    }

    if (pedido.estado !== EstadoPedido.PAGADO) {
      const msgExtra =
        pedido.estado === EstadoPedido.ORDENADO ? ' El pedido debe estar PAGADO.' : '';
      throw new AppError(
        409,
        'TRANSICION_INVALIDA',
        `No se puede pasar de ${pedido.estado} a ENTREGADO.${msgExtra}`,
        [
          {
            estado_actual: pedido.estado,
            estados_permitidos: this.obtenerEstadosPermitidos(pedido.estado),
          },
        ]
      );
    }

    const fechaEntregaReal = new Date();
    const actualizado = await this.pedidosRepo.registrarEntrega(id, fechaEntregaReal);

    pedidosEvents.emit('pedido.entregado', { pedidoId: actualizado.id, clienteId: actualizado.cliente_id });

    return {
      id: actualizado.id,
      estado: actualizado.estado,
      fecha_entrega_real: this.formatIsoUtc(actualizado.fecha_entrega_real!),
    };
  }

  async cancelarPedido(
    pedidoIdParam: string,
    user: { id: number; rol: Rol; pasteleria_id?: number },
    body: { motivo?: any }
  ) {
    const id = this.parsePedidoId(pedidoIdParam);

    const pedido = await this.pedidosRepo.findByIdWithDetails(id);
    if (
      !pedido ||
      (user.rol === Rol.CLIENTE && pedido.cliente_id !== user.id) ||
      (user.rol === Rol.REPOSTERA && pedido.pasteleria_id !== user.pasteleria_id)
    ) {
      throw new AppError(404, 'PEDIDO_NO_ENCONTRADO', `No se encontró el pedido ${id}.`, []);
    }

    if (pedido.estado === EstadoPedido.ENTREGADO || pedido.estado === EstadoPedido.CANCELADO) {
      throw new AppError(
        409,
        'TRANSICION_INVALIDA',
        `No se puede pasar de ${pedido.estado} a CANCELADO.`,
        [
          {
            estado_actual: pedido.estado,
            estados_permitidos: [],
          },
        ]
      );
    }

    if (user.rol === Rol.CLIENTE && pedido.estado === EstadoPedido.PAGADO) {
      throw new AppError(
        403,
        'CANCELACION_NO_PERMITIDA',
        'Un pedido PAGADO solo puede ser cancelado por la repostera.',
        [{ estado_actual: EstadoPedido.PAGADO }]
      );
    }

    let motivo: string | null = null;
    if (body && body.motivo !== undefined && body.motivo !== null) {
      if (typeof body.motivo !== 'string') {
        throw new AppError(400, 'CUERPO_INVALIDO', 'El campo motivo debe ser texto.', [
          { campo: 'motivo', valor_recibido: body.motivo },
        ]);
      }
      if (body.motivo.length > 200) {
        throw new AppError(
          422,
          'MOTIVO_MUY_LARGO',
          'El motivo de cancelación no puede exceder 200 caracteres.',
          [{ campo: 'motivo', longitud: body.motivo.length, maximo: 200 }]
        );
      }
      motivo = body.motivo;
    }

    const fechaCancelacion = new Date();
    const actualizado = await this.pedidosRepo.registrarCancelacion(
      id,
      motivo,
      fechaCancelacion,
      user.rol
    );

    pedidosEvents.emit('pedido.cancelado', {
      pedidoId: actualizado.id,
      clienteId: actualizado.cliente_id,
      pasteleriaId: actualizado.pasteleria_id,
      canceladoPor: user.rol,     // el rol de quien hizo la petición (del JWT)
      motivo: motivo ?? null,
    });

    return {
      id: actualizado.id,
      estado: actualizado.estado,
      motivo_cancelacion: actualizado.motivo_cancelacion,
      fecha_cancelacion: this.formatIsoUtc(actualizado.fecha_cancelacion!),
      cancelado_por: actualizado.cancelado_por,
    };
  }
}
