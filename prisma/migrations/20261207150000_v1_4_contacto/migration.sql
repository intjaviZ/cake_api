-- CreateTable
CREATE TABLE `mensajes_contacto` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `pasteleria_id` INTEGER NULL,
    `nombre` VARCHAR(100) NOT NULL,
    `email` VARCHAR(150) NOT NULL,
    `telefono` VARCHAR(20) NULL,
    `asunto` VARCHAR(120) NOT NULL,
    `mensaje` VARCHAR(1000) NOT NULL,
    `estado` ENUM('RECIBIDO', 'LEIDO', 'RESPONDIDO') NOT NULL DEFAULT 'RECIBIDO',
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `mensajes_contacto_usuario_id_idx`(`usuario_id`),
    INDEX `mensajes_contacto_pasteleria_id_idx`(`pasteleria_id`),
    INDEX `mensajes_contacto_fecha_creacion_idx`(`fecha_creacion`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `mensajes_contacto` ADD CONSTRAINT `mensajes_contacto_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `mensajes_contacto` ADD CONSTRAINT `mensajes_contacto_pasteleria_id_fkey` FOREIGN KEY (`pasteleria_id`) REFERENCES `pastelerias`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
