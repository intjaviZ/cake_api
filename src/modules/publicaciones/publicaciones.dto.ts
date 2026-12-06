export interface CreatePublicacionDTO {
  titulo: string;
  descripcion: string;
  sabor_id: number;
  precio_base_porcion: number;
  porciones: number;
  imagen_id: number;
}

export interface UpdatePublicacionDTO {
  titulo?: string;
  descripcion?: string;
  sabor_id?: number;
  precio_base_porcion?: number;
  porciones?: number;
  imagen_id?: number;
}

export interface ListPublicacionesQueryDTO {
  pasteleria_id?: number;
  sabor_id?: number;
  orden: 'fecha' | 'precio';
  direccion: 'asc' | 'desc';
  incluir_inactivas: boolean;
  repostera_pasteleria_id?: number;
  page: number;
  limit: number;
}

export interface CreatePublicacionPersistenceInput {
  pasteleria_id: number;
  titulo: string;
  descripcion: string;
  sabor_id: number;
  precio_base_porcion: number;
  porciones: number;
  precio_total: number;
  imagen_id: number;
}

export interface UpdatePublicacionPersistenceInput {
  titulo?: string;
  descripcion?: string;
  sabor_id?: number;
  precio_base_porcion?: number;
  porciones?: number;
  precio_total?: number;
  imagen_id?: number;
}
