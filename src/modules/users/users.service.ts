import { AppError } from '../../shared/errors/AppError';
import { IUsersRepository } from './users.repository';

export class UsersService {
  constructor(private readonly usersRepo: IUsersRepository) {}

  async obtenerPerfil(userId: number) {
    const usuario = await this.usersRepo.findByIdWithPasteleria(userId);
    if (!usuario) {
      throw new AppError(
        404,
        'USUARIO_NO_ENCONTRADO',
        'El usuario autenticado no fue encontrado.',
        []
      );
    }

    return {
      id: usuario.id,
      nombre: usuario.nombre,
      telefono: usuario.telefono,
      email: usuario.email,
      rol: usuario.rol,
      pasteleria_id: usuario.pasteleria_id ?? null,
      pasteleria_nombre: usuario.pasteleria?.nombre ?? null,
    };
  }
}
