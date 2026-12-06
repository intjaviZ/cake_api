import { EstadoPedido, TipoEntrega } from '@prisma/client';

export interface DistribucionInputDTO {
  porciones_torta: number;
  cantidad: number;
}

export interface DireccionEntregaInputDTO {
  direccion: string;
  referencias?: string | null;
  latitud?: number | null;
  longitud?: number | null;
}

export interface ItemPedidoInputDTO {
  pastel_catalogo_id: number;
  relleno_id?: number | null;
  publicacion_id?: number | null;
  imagen_referencia_id?: number | null;
  porciones_totales: number;
  color_primario?: string | null;
  color_secundario?: string | null;
  dedicatoria?: string | null;
  distribucion?: DistribucionInputDTO[];
}

export interface CreatePedidoDTO {
  pasteleria_id: number;
  fecha_entrega_esperada: string;
  tipo_entrega?: TipoEntrega | string;
  direccion_entrega?: DireccionEntregaInputDTO | null;
  notas_entrega?: string | null;
  metodo_pago?: string;
  items: ItemPedidoInputDTO[];
}

export interface ListPedidosQueryDTO {
  estado?: EstadoPedido;
  tipo_entrega?: TipoEntrega;
  pasteleria_id?: number;
  fecha_desde?: string;
  fecha_hasta?: string;
  campo_fecha?: 'creacion' | 'entrega';
  cliente_id?: number;
  page: number;
  limit: number;
}

export interface CreatePedidoPersistenceInput {
  cliente_id: number;
  pasteleria_id: number;
  fecha_creacion: Date;
  fecha_entrega_esperada: Date;
  estado: EstadoPedido;
  total_estimado: number | null;
  tipo_entrega: TipoEntrega;
  direccion_entrega: {
    direccion: string;
    referencias: string | null;
    latitud: number | null;
    longitud: number | null;
  } | null;
  notas_entrega: string | null;
  items: {
    pastel_catalogo_id: number;
    relleno_id: number | null;
    publicacion_id: number | null;
    imagen_referencia_id: number | null;
    porciones_totales: number;
    color_primario: string | null;
    color_secundario: string | null;
    dedicatoria: string | null;
    precio_unitario: number | null;
    distribucion: DistribucionInputDTO[];
  }[];
}
