import { PrismaClient, EstadoPedido, Rol, Prisma } from '@prisma/client';
import { CreatePedidoPersistenceInput, ListPedidosQueryDTO } from './pedidos.dto';

export interface IPedidosRepository {
  create(data: CreatePedidoPersistenceInput): Promise<any>;
  findByIdWithDetails(id: number): Promise<any | null>;
  findManyPaginated(filters: ListPedidosQueryDTO): Promise<{ pedidos: any[]; total: number }>;
  registrarCotizacion(
    id: number,
    precioFinal: number,
    notasCotizacion: string | null,
    fechaCotizacion: Date
  ): Promise<any>;
  aceptarCotizacion(id: number): Promise<any>;
  registrarPago(id: number, montoRecibido: number, fechaPago: Date): Promise<any>;
  registrarEntrega(id: number, fechaEntregaReal: Date): Promise<any>;
  registrarCancelacion(
    id: number,
    motivo: string | null,
    fechaCancelacion: Date,
    canceladoPor: Rol
  ): Promise<any>;
}

export class PrismaPedidosRepository implements IPedidosRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreatePedidoPersistenceInput) {
    return this.prisma.pedido.create({
      data: {
        cliente_id: data.cliente_id,
        pasteleria_id: data.pasteleria_id,
        fecha_creacion: data.fecha_creacion,
        fecha_entrega_esperada: data.fecha_entrega_esperada,
        estado: data.estado,
        total_estimado: data.total_estimado,
        metodo_pago: 'EFECTIVO_FISICO',
        tipo_entrega: data.tipo_entrega,
        notas_entrega: data.notas_entrega,
        ...(data.direccion_entrega
          ? {
              direccion_entrega: {
                create: {
                  direccion: data.direccion_entrega.direccion,
                  referencias: data.direccion_entrega.referencias,
                  latitud: data.direccion_entrega.latitud,
                  longitud: data.direccion_entrega.longitud,
                },
              },
            }
          : {}),
        items: {
          create: data.items.map((item) => ({
            pastel_catalogo_id: item.pastel_catalogo_id,
            relleno_id: item.relleno_id,
            publicacion_id: item.publicacion_id,
            imagen_referencia_id: item.imagen_referencia_id,
            porciones_totales: item.porciones_totales,
            color_primario: item.color_primario,
            color_secundario: item.color_secundario,
            dedicatoria: item.dedicatoria,
            precio_unitario: item.precio_unitario,
            distribucion: {
              create: item.distribucion.map((d) => ({
                porciones_torta: d.porciones_torta,
                cantidad: d.cantidad,
              })),
            },
          })),
        },
      },
      include: {
        pasteleria: { select: { id: true, nombre: true } },
        direccion_entrega: true,
        items: {
          include: {
            distribucion: true,
          },
        },
      },
    });
  }

  async findByIdWithDetails(id: number) {
    return this.prisma.pedido.findUnique({
      where: { id },
      include: {
        cliente: {
          select: { id: true, nombre: true, telefono: true },
        },
        pasteleria: {
          select: { id: true, nombre: true },
        },
        direccion_entrega: true,
        items: {
          include: {
            pastel: { select: { nombre: true } },
            relleno: { select: { nombre: true } },
            publicacion: { select: { titulo: true } },
            distribucion: true,
          },
        },
      },
    });
  }

  async findManyPaginated(filters: ListPedidosQueryDTO) {
    const where: Prisma.PedidoWhereInput = {};

    if (filters.cliente_id !== undefined) {
      where.cliente_id = filters.cliente_id;
    }

    if (filters.pasteleria_id !== undefined) {
      where.pasteleria_id = filters.pasteleria_id;
    }

    if (filters.estado) {
      where.estado = filters.estado;
    }

    if (filters.tipo_entrega) {
      where.tipo_entrega = filters.tipo_entrega;
    }

    if (filters.fecha_desde || filters.fecha_hasta) {
      const campo = filters.campo_fecha === 'entrega' ? 'fecha_entrega_esperada' : 'fecha_creacion';
      where[campo] = {};
      if (filters.fecha_desde) {
        (where[campo] as Prisma.DateTimeFilter).gte = new Date(`${filters.fecha_desde}T00:00:00.000Z`);
      }
      if (filters.fecha_hasta) {
        (where[campo] as Prisma.DateTimeFilter).lte = new Date(`${filters.fecha_hasta}T23:59:59.999Z`);
      }
    }

    const skip = (filters.page - 1) * filters.limit;

    const [pedidos, total] = await Promise.all([
      this.prisma.pedido.findMany({
        where,
        skip,
        take: filters.limit,
        orderBy: { fecha_creacion: 'desc' },
        include: {
          pasteleria: { select: { id: true, nombre: true } },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.pedido.count({ where }),
    ]);

    return { pedidos, total };
  }

  async registrarCotizacion(
    id: number,
    precioFinal: number,
    notasCotizacion: string | null,
    fechaCotizacion: Date
  ) {
    return this.prisma.pedido.update({
      where: { id },
      data: {
        estado: EstadoPedido.COTIZADO,
        total_estimado: precioFinal,
        notas_cotizacion: notasCotizacion,
        fecha_cotizacion: fechaCotizacion,
      },
    });
  }

  async aceptarCotizacion(id: number) {
    return this.prisma.pedido.update({
      where: { id },
      data: {
        estado: EstadoPedido.ORDENADO,
      },
    });
  }

  async registrarPago(id: number, montoRecibido: number, fechaPago: Date) {
    return this.prisma.pedido.update({
      where: { id },
      data: {
        estado: EstadoPedido.PAGADO,
        monto_recibido: montoRecibido,
        fecha_pago: fechaPago,
      },
    });
  }

  async registrarEntrega(id: number, fechaEntregaReal: Date) {
    return this.prisma.pedido.update({
      where: { id },
      data: {
        estado: EstadoPedido.ENTREGADO,
        fecha_entrega_real: fechaEntregaReal,
      },
    });
  }

  async registrarCancelacion(
    id: number,
    motivo: string | null,
    fechaCancelacion: Date,
    canceladoPor: Rol
  ) {
    return this.prisma.pedido.update({
      where: { id },
      data: {
        estado: EstadoPedido.CANCELADO,
        motivo_cancelacion: motivo,
        fecha_cancelacion: fechaCancelacion,
        cancelado_por: canceladoPor,
      },
    });
  }
}
