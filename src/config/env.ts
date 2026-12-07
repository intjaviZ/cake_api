import dotenv from 'dotenv';
dotenv.config();

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'secret_key_dev',
  JWT_EXPIRES_IN: Number(process.env.JWT_EXPIRES_IN) || 3600,
  CONTACTO_NOMBRE_NEGOCIO: process.env.CONTACTO_NOMBRE_NEGOCIO || 'Pastelería App',
  CONTACTO_EMAIL: process.env.CONTACTO_EMAIL || 'soporte@pasteleria.com',
  CONTACTO_TELEFONO: process.env.CONTACTO_TELEFONO || '+529611234567',
  CONTACTO_WHATSAPP: process.env.CONTACTO_WHATSAPP || '529611234567',
  CONTACTO_HORARIO_ATENCION:
    process.env.CONTACTO_HORARIO_ATENCION || 'Lunes a Sábado, 9:00 a 19:00 hrs',
};