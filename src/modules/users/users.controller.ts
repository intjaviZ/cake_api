import { Request, Response, NextFunction } from 'express';
import { UsersService } from './users.service';

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.usersService.obtenerPerfil(req.user!.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
