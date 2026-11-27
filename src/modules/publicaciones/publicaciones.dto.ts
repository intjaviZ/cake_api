export interface CreatePublicacionDTO {
  titulo: string;
  descripcion: string;
  sabor_id: number;
  precio_base_porcion: number;
  imagen_id: number;
}

export interface UpdatePublicacionDTO {
  titulo?: string;
  descripcion?: string;
  sabor_id?: number;
  precio_base_porcion?: number;
  imagen_id?: number;
}

export interface ListPublicacionesQueryDTO {
  sabor_id?: number;
  orden: 'fecha' | 'precio';
  direccion: 'asc' | 'desc';
  incluir_inactivas: boolean;
  page: number;
  limit: number;
}

export interface CreatePublicacionPersistenceInput {
  titulo: string;
  descripcion: string;
  sabor_id: number;
  precio_base_porcion: number;
  imagen_id: number;
}

export interface UpdatePublicacionPersistenceInput {
  titulo?: string;
  descripcion?: string;
  sabor_id?: number;
  precio_base_porcion?: number;
  imagen_id?: number;
}
