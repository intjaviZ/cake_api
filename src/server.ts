import app from './app';
import { env } from './config/env';
import { imagenesService } from './modules/imagenes/imagenes.routes';

const ONE_HOUR_MS = 60 * 60 * 1000;

app.listen(env.PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${env.PORT}/api/v1`);

  // Limpieza periódica de imágenes huérfanas con más de 24 horas
  setInterval(() => {
    imagenesService.limpiarImagenesHuerfanas(24).catch((err) => {
      console.error('[Cleanup Imágenes Error]:', err);
    });
  }, ONE_HOUR_MS).unref();
});