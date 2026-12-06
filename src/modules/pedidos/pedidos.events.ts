// src/modules/pedidos/pedidos.events.ts
import { EventEmitter } from 'node:events';
import { Rol, TipoEntrega } from '@prisma/client';

/** Eventos que emite PedidosService y los datos que viaja con cada uno. */
export interface PedidoEventos {
  'pedido.creado': {
    pedidoId: number;
    pasteleriaId: number;
    estado: string;
    tipoEntrega: TipoEntrega;
    tieneImagenReferencia: boolean;
  };
  'pedido.cotizado': { pedidoId: number; clienteId: number; totalEstimado: number };
  'pedido.cotizacion_aceptada': { pedidoId: number; pasteleriaId: number };
  'pedido.cancelado': {
    pedidoId: number;
    clienteId: number;
    pasteleriaId: number;
    canceladoPor: Rol;
    motivo: string | null;
  };
  'pedido.entregado': { pedidoId: number; clienteId: number };
}

/**
 * Bus de eventos tipado. PedidosService emite; quien quiera reaccionar escucha.
 * PedidosService no sabe que existen las notificaciones (Abierto/Cerrado).
 */
class PedidosEventBus {
  private readonly emisor = new EventEmitter();

  emit<K extends keyof PedidoEventos>(evento: K, datos: PedidoEventos[K]): void {
    this.emisor.emit(evento, datos);
  }

  on<K extends keyof PedidoEventos>(
    evento: K,
    manejador: (datos: PedidoEventos[K]) => void | Promise<void>
  ): void {
    this.emisor.on(evento, (datos: PedidoEventos[K]) => {
      // El manejador corre aparte de la petición HTTP y un error suyo jamás la afecta.
      Promise.resolve()
        .then(() => manejador(datos))
        .catch(error => console.error(`[eventos] Error en el manejador de "${evento}":`, error));
    });
  }
}

export const pedidosEvents = new PedidosEventBus();
