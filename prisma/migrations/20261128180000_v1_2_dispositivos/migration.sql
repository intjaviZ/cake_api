-- CreateTable
CREATE TABLE `dispositivos_usuario` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `token` VARCHAR(768) NOT NULL,
    `plataforma` ENUM('ANDROID') NOT NULL DEFAULT 'ANDROID',
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `dispositivos_usuario_token_key`(`token`),
    INDEX `dispositivos_usuario_usuario_id_idx`(`usuario_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `dispositivos_usuario` ADD CONSTRAINT `dispositivos_usuario_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
