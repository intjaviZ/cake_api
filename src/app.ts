import path from 'path';
import express from 'express';
import cors from 'cors';
import authRoutes from './modules/auth/auth.routes';
import catalogoRoutes from './modules/catalogo/catalogo.routes';
import pedidosRoutes from './modules/pedidos/pedidos.routes';
import reportesRoutes from './modules/reportes/reportes.routes';
import imagenesRoutes from './modules/imagenes/imagenes.routes';
import publicacionesRoutes from './modules/publicaciones/publicaciones.routes';
import dispositivosRoutes from './modules/dispositivos/dispositivos.routes';
import pasteleriasRoutes from './modules/pastelerias/pastelerias.routes';
import contactoRoutes from './modules/contacto/contacto.routes';
import usersRoutes from './modules/users/users.routes';
import { errorHandler } from './shared/middlewares/error.middleware';

const app = express();

app.use(cors());
app.use(express.json());

// Landing page pública para registro de pastelerías
app.use(express.static(path.join(__dirname, '..', 'public')));

// Montaje bajo Base URL /api/v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', catalogoRoutes);
app.use('/api/v1/pedidos', pedidosRoutes);
app.use('/api/v1/reportes', reportesRoutes);
app.use('/api/v1/imagenes', imagenesRoutes);
app.use('/api/v1/publicaciones', publicacionesRoutes);
app.use('/api/v1/dispositivos', dispositivosRoutes);
app.use('/api/v1/pastelerias', pasteleriasRoutes);
app.use('/api/v1/contacto', contactoRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/usuarios', usersRoutes);

// Middleware global de errores (siempre al final)
app.use(errorHandler);

export default app;