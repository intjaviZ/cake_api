// src/modules/notificaciones/notificaciones.service.ts
import { Rol, TipoEntrega } from '@prisma/client';
import { obtenerMessaging } from '../../config/firebase';
import { prisma } from '../../config/database';
import { INotificacionesService, NotificacionPayload } from './notificaciones.types';

/** FCM acepta como máximo 500 tokens por llamada a sendEachForMulticast. */
const MAX_TOKENS_POR_ENVIO = 500;

/** Códigos con los que FCM indica que un token ya no sirve (app desinstalada o token vencido). */
const CODIGOS_TOKEN_INVALIDO = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

/**
 * Servicio de notificaciones push vía FCM.
 *
 * Reglas del contrato:
 * - Asíncrono, después de confirmar la operación.
 * - Un fallo en el envío nunca cambia la respuesta ni el estado del pedido:
 *   por eso NINGÚN método público lanza errores (ver ejecutarSeguro).
 * - Si el destinatario no tiene dispositivos registrados, no se envía nada.
 * - Si FCM informa que un token ya no es válido, se elimina.
 * - Quien realiza la acción no recibe aviso de ella (lo garantiza a quién se destina cada evento).
 */
export class NotificacionesService implements INotificacionesService {

  /** Formato de moneda: $1,850.00 */
  private formatMoneda(monto: number): string {
    return '$' + monto.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  /**
   * Envuelve cualquier acción para que un error (BD, red, Firebase) se registre
   * en el log en lugar de propagarse.
   */
  private async ejecutarSeguro(contexto: string, accion: () => Promise<void>): Promise<void> {
    try {
      await accion();
    } catch (error) {
      console.error(`[NotificacionesService] Error en ${contexto}:`, error);
    }
  }

  /** Envía a todos los dispositivos registrados de un usuario. */
  private async enviarAUsuario(usuarioId: number, payload: NotificacionPayload): Promise<void> {
    const dispositivos = await prisma.dispositivoUsuario.findMany({
      where: { usuario_id: usuarioId },
      select: { token: true },
    });

    await this.enviarATokens(dispositivos.map(d => d.token), payload);
  }

  /** Envía a todos los dispositivos de la REPOSTERA dueña de la pastelería del pedido. */
  private async enviarAReposteraDePasteleria(
    pasteleriaId: number,
    payload: NotificacionPayload
  ): Promise<void> {
    const dispositivos = await prisma.dispositivoUsuario.findMany({
      where: {
        usuario: {
          rol: Rol.REPOSTERA,
          pasteleria_id: pasteleriaId,
        },
      },
      select: { token: true },
    });

    await this.enviarATokens(dispositivos.map(d => d.token), payload);
  }

  /** Quita repetidos y envía por lotes de 500 tokens. */
  private async enviarATokens(tokens: string[], payload: NotificacionPayload): Promise<void> {
    const unicos = Array.from(new Set(tokens));
    if (unicos.length === 0) return; // sin dispositivos: no se envía nada

    for (let i = 0; i < unicos.length; i += MAX_TOKENS_POR_ENVIO) {
      await this.enviarLote(unicos.slice(i, i + MAX_TOKENS_POR_ENVIO), payload);
    }
  }

  /** Envía un lote a FCM y elimina de la BD los tokens que FCM reporte como inválidos. */
  private async enviarLote(tokens: string[], payload: NotificacionPayload): Promise<void> {
    const messaging = obtenerMessaging();
    if (!messaging) return; // Firebase no inicializado: notificaciones desactivadas

    const respuesta = await messaging.sendEachForMulticast({
      tokens,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      // Todos los valores de data deben ser string
      data: {
        tipo: payload.tipo,
        pedido_id: String(payload.pedidoId),
        estado: payload.estado,
      },
      // Prioridad alta: que el aviso llegue de inmediato aunque el teléfono esté en reposo
      android: { priority: 'high' },
    });

    if (respuesta.failureCount === 0) return;

    const tokensInvalidos: string[] = [];
    respuesta.responses.forEach((resultado, indice) => {
      if (resultado.success || !resultado.error) return;

      if (CODIGOS_TOKEN_INVALIDO.has(resultado.error.code)) {
        tokensInvalidos.push(tokens[indice]);
      } else {
        // Otros errores (credenciales, cuota, proyecto equivocado...) no se resuelven borrando el token
        console.error(
          `[NotificacionesService] FCM rechazó un envío (${resultado.error.code}): ${resultado.error.message}`
        );
      }
    });

    if (tokensInvalidos.length > 0) {
      await prisma.dispositivoUsuario.deleteMany({
        where: { token: { in: tokensInvalidos } },
      });
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Eventos públicos (los invoca el listener de eventos de pedidos)
  // ─────────────────────────────────────────────────────────────

  /** NUEVO_PEDIDO · POST /pedidos · Destinatario: la REPOSTERA de la pastelería del pedido */
  async notificarNuevoPedido(
    pedidoId: number,
    pasteleriaId: number,
    estado: string,
    tipoEntrega: TipoEntrega,
    tieneImagenReferencia: boolean
  ): Promise<void> {
    const esPendientePrecio = estado === 'PENDIENTE_PRECIO';
    let body = 'Un cliente hizo un pedido nuevo.';

    if (esPendientePrecio) {
      if (tieneImagenReferencia && tipoEntrega === TipoEntrega.DOMICILIO) {
        body =
          'Un cliente envió un pedido a domicilio con imagen de referencia. Falta definir el precio.';
      } else if (tipoEntrega === TipoEntrega.DOMICILIO) {
        body = 'Un cliente envió un pedido con entrega a domicilio. Falta definir el precio.';
      } else {
        body = 'Un cliente envió un pedido con imagen de referencia. Falta definir el precio.';
      }
    }

    await this.ejecutarSeguro('NUEVO_PEDIDO', () =>
      this.enviarAReposteraDePasteleria(pasteleriaId, {
        tipo: 'NUEVO_PEDIDO',
        pedidoId,
        estado,
        title: `Nuevo pedido #${pedidoId}`,
        body,
      })
    );
  }

  /** COTIZACION_LISTA · POST /pedidos/{id}/cotizar · Destinatario: el CLIENTE dueño */
  async notificarCotizacionLista(
    pedidoId: number,
    clienteId: number,
    totalEstimado: number
  ): Promise<void> {
    await this.ejecutarSeguro('COTIZACION_LISTA', () =>
      this.enviarAUsuario(clienteId, {
        tipo: 'COTIZACION_LISTA',
        pedidoId,
        estado: 'COTIZADO',
        title: `Tu pedido #${pedidoId} tiene precio`,
        body: `La repostera cotizó tu pedido en ${this.formatMoneda(totalEstimado)}. Revísalo y acéptalo para confirmarlo.`,
      })
    );
  }

  /** COTIZACION_ACEPTADA · POST /pedidos/{id}/aceptar-cotizacion · Destinatario: la REPOSTERA de la pastelería */
  async notificarCotizacionAceptada(pedidoId: number, pasteleriaId: number): Promise<void> {
    await this.ejecutarSeguro('COTIZACION_ACEPTADA', () =>
      this.enviarAReposteraDePasteleria(pasteleriaId, {
        tipo: 'COTIZACION_ACEPTADA',
        pedidoId,
        estado: 'ORDENADO',
        title: 'Cotización aceptada',
        body: `El cliente aceptó el precio del pedido #${pedidoId}.`,
      })
    );
  }

  /**
   * PEDIDO_CANCELADO · POST /pedidos/{id}/cancelar
   * Si cancela el CLIENTE → la REPOSTERA de la pastelería. Si cancela la REPOSTERA → el CLIENTE dueño.
   */
  async notificarPedidoCancelado(
    pedidoId: number,
    clienteId: number,
    pasteleriaId: number,
    canceladoPor: Rol,
    motivo: string | null
  ): Promise<void> {
    const sufijo = motivo ? ` Motivo: ${motivo}` : '';

    await this.ejecutarSeguro('PEDIDO_CANCELADO', async () => {
      if (canceladoPor === Rol.CLIENTE) {
        await this.enviarAReposteraDePasteleria(pasteleriaId, {
          tipo: 'PEDIDO_CANCELADO',
          pedidoId,
          estado: 'CANCELADO',
          title: `Pedido #${pedidoId} cancelado`,
          body: `El cliente canceló el pedido #${pedidoId}.${sufijo}`,
        });
      } else {
        await this.enviarAUsuario(clienteId, {
          tipo: 'PEDIDO_CANCELADO',
          pedidoId,
          estado: 'CANCELADO',
          title: `Pedido #${pedidoId} cancelado`,
          body: `La repostera canceló tu pedido #${pedidoId}.${sufijo}`,
        });
      }
    });
  }

  /** PEDIDO_ENTREGADO · POST /pedidos/{id}/entregar · Destinatario: el CLIENTE dueño */
  async notificarPedidoEntregado(pedidoId: number, clienteId: number): Promise<void> {
    await this.ejecutarSeguro('PEDIDO_ENTREGADO', () =>
      this.enviarAUsuario(clienteId, {
        tipo: 'PEDIDO_ENTREGADO',
        pedidoId,
        estado: 'ENTREGADO',
        title: `Pedido #${pedidoId} entregado`,
        body: `Tu pedido #${pedidoId} fue entregado. ¡Gracias por tu compra!`,
      })
    );
  }
}
