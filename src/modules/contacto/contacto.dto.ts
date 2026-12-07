import { Rol } from '@prisma/client';

export interface CreateMensajeContactoDTO {
  nombre: unknown;
  email: unknown;
  telefono?: unknown;
  asunto: unknown;
  mensaje: unknown;
  pasteleria_id?: unknown;
}

export interface CreateMensajeContactoPersistenceInput {
  usuario_id: number;
  pasteleria_id: number | null;
  nombre: string;
  email: string;
  telefono: string | null;
  asunto: string;
  mensaje: string;
}

export interface ListMensajesContactoFilter {
  usuarioId: number;
  rol: Rol;
  pasteleriaId?: number;
  page: number;
  limit: number;
}
