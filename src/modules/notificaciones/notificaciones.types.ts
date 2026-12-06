// src/modules/notificaciones/notificaciones.types.ts
import { Rol, TipoEntrega } from '@prisma/client';

/** Tipos de notificación definidos en el contrato (sección 11). */
export type TipoNotificacion =
  | 'NUEVO_PEDIDO'
  | 'COTIZACION_LISTA'
  | 'COTIZACION_ACEPTADA'
  | 'PEDIDO_CANCELADO'
  | 'PEDIDO_ENTREGADO';

export interface NotificacionPayload {
  tipo: TipoNotificacion;
  pedidoId: number;
  estado: string;
  title: string;
  body: string;
}

/**
 * Lo único que el resto de la aplicación conoce de las notificaciones.
 * Nadie fuera de este módulo depende de Firebase (Inversión de Dependencias).
 */
export interface INotificacionesService {
  notificarNuevoPedido(
    pedidoId: number,
    pasteleriaId: number,
    estado: string,
    tipoEntrega: TipoEntrega,
    tieneImagenReferencia: boolean
  ): Promise<void>;
  notificarCotizacionLista(pedidoId: number, clienteId: number, totalEstimado: number): Promise<void>;
  notificarCotizacionAceptada(pedidoId: number, pasteleriaId: number): Promise<void>;
  notificarPedidoCancelado(
    pedidoId: number,
    clienteId: number,
    pasteleriaId: number,
    canceladoPor: Rol,
    motivo: string | null
  ): Promise<void>;
  notificarPedidoEntregado(pedidoId: number, clienteId: number): Promise<void>;
}
