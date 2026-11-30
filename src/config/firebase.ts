// src/config/firebase.ts
import { initializeApp, cert, getApps, type App, Credential } from 'firebase-admin/app';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';
import path from 'path';

let messagingInstance: Messaging | null = null;

/**
 * Elige la credencial según lo que haya en el .env:
 *  - Opción B: FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (útil al desplegar)
 *  - Opción A: GOOGLE_APPLICATION_CREDENTIALS (ruta al JSON), o secrets/serviceAccountKey.json por defecto
 */
function crearCredencial(): Credential {
  const {
    FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY,
    GOOGLE_APPLICATION_CREDENTIALS,
  } = process.env;

  if (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
    return cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      // En el .env los saltos de línea de la clave vienen escritos como \n
      privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    });
  }

  const rutaArchivo = GOOGLE_APPLICATION_CREDENTIALS
    ? path.resolve(GOOGLE_APPLICATION_CREDENTIALS)
    : path.resolve(__dirname, '../../secrets/serviceAccountKey.json');

  return cert(rutaArchivo);
}

/**
 * Se llama UNA vez al arrancar el servidor.
 * Si Firebase está mal configurado, la API arranca igual (las notificaciones quedan
 * desactivadas): el contrato dice que un fallo de notificaciones nunca debe afectar a los pedidos.
 */
export function inicializarFirebase(): void {
  if (messagingInstance) return;

  try {
    const app: App = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: crearCredencial(),
    });

    messagingInstance = getMessaging(app);
    console.log('[firebase] Inicializado correctamente.');
  } catch (error) {
    console.error('[firebase] No se pudo inicializar. Las notificaciones push quedan desactivadas:', error);
  }
}

/** Devuelve null si Firebase no está inicializado; quien lo use debe tolerarlo. */
export function obtenerMessaging(): Messaging | null {
  return messagingInstance;
}
