import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Rol } from '@prisma/client';
import { IAuthRepository } from './auth.repository';
import { RegisterDTO, RegisterBakeryDTO, LoginDTO } from './auth.dto';
import { AppError } from '../../shared/errors/AppError';
import { env } from '../../config/env';

export class AuthService {
  constructor(private readonly authRepo: IAuthRepository) {}

  private formatIsoUtc(date: Date): string {
    return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  async register(dto: RegisterDTO) {
    const { nombre, telefono, email, password } = dto ?? ({} as RegisterDTO);

    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo email es obligatorio y debe tener un formato válido.', [
        { campo: 'email', valor_recibido: email ?? null },
      ]);
    }

    if (password === undefined || password === null || typeof password !== 'string' || password.trim() === '') {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo password es obligatorio.', [
        { campo: 'password', valor_recibido: null },
      ]);
    }

    if (!nombre || typeof nombre !== 'string' || !telefono || typeof telefono !== 'string') {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'Los campos nombre y telefono son obligatorios.');
    }

    if (password.length < 8) {
      throw new AppError(422, 'PASSWORD_DEBIL', 'La contraseña debe tener al menos 8 caracteres.', [
        { campo: 'password', longitud: password.length, minimo: 8 },
      ]);
    }

    const emailNorm = email.toLowerCase().trim();
    const existente = await this.authRepo.findByEmail(emailNorm);
    if (existente) {
      throw new AppError(409, 'EMAIL_DUPLICADO', 'Ya existe una cuenta con ese email.', []);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const nuevoUsuario = await this.authRepo.createCliente({
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      email: emailNorm,
      passwordHash,
    });

    return {
      id: nuevoUsuario.id,
      nombre: nuevoUsuario.nombre,
      telefono: nuevoUsuario.telefono,
      email: nuevoUsuario.email,
      rol: nuevoUsuario.rol,
    };
  }

  async registerBakery(dto: RegisterBakeryDTO) {
    if (!dto || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El cuerpo de la solicitud es inválido.');
    }

    if (
      !dto.pasteleria ||
      typeof dto.pasteleria !== 'object' ||
      Array.isArray(dto.pasteleria)
    ) {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El objeto pasteleria es obligatorio.', [
        { campo: 'pasteleria', valor_recibido: dto.pasteleria ?? null },
      ]);
    }

    if (
      !dto.repostera ||
      typeof dto.repostera !== 'object' ||
      Array.isArray(dto.repostera)
    ) {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El objeto repostera es obligatorio.', [
        { campo: 'repostera', valor_recibido: dto.repostera ?? null },
      ]);
    }

    const { nombre: nombrePasteleria, descripcion } = dto.pasteleria;
    const { nombre, telefono, email, password } = dto.repostera;

    if (!nombrePasteleria || typeof nombrePasteleria !== 'string' || nombrePasteleria.trim() === '') {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo pasteleria.nombre es obligatorio.', [
        { campo: 'pasteleria.nombre', valor_recibido: nombrePasteleria ?? null },
      ]);
    }

    if (descripcion !== undefined && descripcion !== null && typeof descripcion !== 'string') {
      throw new AppError(400, 'CUERPO_INVALIDO', 'El campo pasteleria.descripcion debe ser texto.', [
        { campo: 'pasteleria.descripcion', valor_recibido: descripcion },
      ]);
    }

    if (!nombre || typeof nombre !== 'string' || nombre.trim() === '') {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo repostera.nombre es obligatorio.', [
        { campo: 'repostera.nombre', valor_recibido: nombre ?? null },
      ]);
    }

    if (!telefono || typeof telefono !== 'string' || telefono.trim() === '') {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo repostera.telefono es obligatorio.', [
        { campo: 'repostera.telefono', valor_recibido: telefono ?? null },
      ]);
    }

    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError(
        400,
        'CAMPO_REQUERIDO',
        'El campo repostera.email es obligatorio y debe tener un formato válido.',
        [{ campo: 'repostera.email', valor_recibido: email ?? null }]
      );
    }

    if (password === undefined || password === null || typeof password !== 'string' || password.trim() === '') {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'El campo repostera.password es obligatorio.', [
        { campo: 'repostera.password', valor_recibido: null },
      ]);
    }

    // Reglas de negocio (422)
    const nombrePasteleriaTrim = nombrePasteleria.trim();
    if (nombrePasteleriaTrim.length < 3 || nombrePasteleriaTrim.length > 80) {
      throw new AppError(
        422,
        'NOMBRE_PASTELERIA_INVALIDO',
        'El nombre de la pastelería debe tener entre 3 y 80 caracteres.',
        [{ campo: 'pasteleria.nombre', longitud: nombrePasteleriaTrim.length, minimo: 3, maximo: 80 }]
      );
    }

    let descripcionTrim: string | null = null;
    if (typeof descripcion === 'string') {
      const trimmed = descripcion.trim();
      if (trimmed.length > 300) {
        throw new AppError(
          422,
          'DESCRIPCION_MUY_LARGA',
          'La descripción de la pastelería no puede exceder 300 caracteres.',
          [{ campo: 'pasteleria.descripcion', longitud: trimmed.length, maximo: 300 }]
        );
      }
      descripcionTrim = trimmed.length > 0 ? trimmed : null;
    }

    if (password.length < 8) {
      throw new AppError(422, 'PASSWORD_DEBIL', 'La contraseña debe tener al menos 8 caracteres.', [
        { campo: 'repostera.password', longitud: password.length, minimo: 8 },
      ]);
    }

    // Unicidad (409)
    const emailNorm = email.toLowerCase().trim();
    const usuarioExistente = await this.authRepo.findByEmail(emailNorm);
    if (usuarioExistente) {
      throw new AppError(409, 'EMAIL_DUPLICADO', 'Ya existe una cuenta con ese email.', []);
    }

    const pasteleriaExistente = await this.authRepo.findPasteleriaByNombre(nombrePasteleriaTrim);
    if (pasteleriaExistente) {
      throw new AppError(
        409,
        'NOMBRE_PASTELERIA_DUPLICADO',
        'Ya existe una pastelería con ese nombre.',
        [{ campo: 'pasteleria.nombre', valor_recibido: nombrePasteleriaTrim }]
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { pasteleria, usuario } = await this.authRepo.createBakeryAndRepostera({
      pasteleria: {
        nombre: nombrePasteleriaTrim,
        descripcion: descripcionTrim,
      },
      repostera: {
        nombre: nombre.trim(),
        telefono: telefono.trim(),
        email: emailNorm,
        passwordHash,
      },
    });

    return {
      pasteleria: {
        id: pasteleria.id,
        nombre: pasteleria.nombre,
        descripcion: pasteleria.descripcion,
        activa: pasteleria.activa,
        fecha_creacion: this.formatIsoUtc(pasteleria.fecha_creacion),
      },
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        telefono: usuario.telefono,
        email: usuario.email,
        rol: usuario.rol,
        pasteleria_id: usuario.pasteleria_id,
      },
    };
  }

  async login(dto: LoginDTO) {
    const { email, password } = dto ?? ({} as LoginDTO);

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      throw new AppError(400, 'CAMPO_REQUERIDO', 'Email y contraseña son obligatorios.');
    }

    const usuario = await this.authRepo.findByEmail(email.toLowerCase().trim());
    if (!usuario) {
      throw new AppError(401, 'CREDENCIALES_INVALIDAS', 'Email o contraseña incorrectos.', []);
    }

    const passwordValido = await bcrypt.compare(password, usuario.password);
    if (!passwordValido) {
      throw new AppError(401, 'CREDENCIALES_INVALIDAS', 'Email o contraseña incorrectos.', []);
    }

    const payload: Record<string, unknown> = {
      sub: String(usuario.id),
      rol: usuario.rol,
    };

    if (usuario.rol === Rol.REPOSTERA && usuario.pasteleria_id !== null) {
      payload.pasteleria_id = usuario.pasteleria_id;
    }

    const accessToken = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    });

    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: env.JWT_EXPIRES_IN,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        pasteleria_id: usuario.pasteleria_id ?? null,
        pasteleria_nombre: usuario.pasteleria?.nombre ?? null,
      },
    };
  }
}
