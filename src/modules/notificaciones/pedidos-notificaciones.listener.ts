// src/modules/notificaciones/pedidos-notificaciones.listener.ts
import { pedidosEvents } from '../pedidos/pedidos.events';
import { INotificacionesService } from './notificaciones.types';

/**
 * Conecta los eventos de pedidos con las notificaciones.
 * Se llama una sola vez al arrancar el servidor.
 */
export function registrarListenersNotificaciones(notificaciones: INotificacionesService): void {
  pedidosEvents.on('pedido.creado', e =>
    notificaciones.notificarNuevoPedido(
      e.pedidoId,
      e.pasteleriaId,
      e.estado,
      e.tipoEntrega,
      e.tieneImagenReferencia
    ));

  pedidosEvents.on('pedido.cotizado', e =>
    notificaciones.notificarCotizacionLista(e.pedidoId, e.clienteId, e.totalEstimado));

  pedidosEvents.on('pedido.cotizacion_aceptada', e =>
    notificaciones.notificarCotizacionAceptada(e.pedidoId, e.pasteleriaId));

  pedidosEvents.on('pedido.cancelado', e =>
    notificaciones.notificarPedidoCancelado(
      e.pedidoId,
      e.clienteId,
      e.pasteleriaId,
      e.canceladoPor,
      e.motivo
    ));

  pedidosEvents.on('pedido.entregado', e =>
    notificaciones.notificarPedidoEntregado(e.pedidoId, e.clienteId));
}
