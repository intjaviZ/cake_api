import { env } from './config/env';
import { inicializarFirebase } from './config/firebase';
import { NotificacionesService } from './modules/notificaciones/notificaciones.service';
import { registrarListenersNotificaciones } from './modules/notificaciones/pedidos-notificaciones.listener';
import app from './app';
import { imagenesService } from './modules/imagenes/imagenes.routes';

const ONE_HOUR_MS = 60 * 60 * 1000;

inicializarFirebase();
registrarListenersNotificaciones(new NotificacionesService());

app.listen(env.PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${env.PORT}/api/v1`);
  console.log(`Landing de registro disponible en http://localhost:${env.PORT}`);

  // Limpieza periódica de imágenes huérfanas con más de 24 horas
  setInterval(() => {
    imagenesService.limpiarImagenesHuerfanas(24).catch((err) => {
      console.error('[Cleanup Imágenes Error]:', err);
    });
  }, ONE_HOUR_MS).unref();
});