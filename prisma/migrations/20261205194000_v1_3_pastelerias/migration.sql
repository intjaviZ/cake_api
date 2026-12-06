-- CreateTable
CREATE TABLE `pastelerias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(80) NOT NULL,
    `descripcion` VARCHAR(300) NULL,
    `activa` BOOLEAN NOT NULL DEFAULT true,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `pastelerias_nombre_key`(`nombre`),
    INDEX `pastelerias_activa_idx`(`activa`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Insertar pastelería inicial para asignar datos existentes (compatibilidad v1.3)
INSERT INTO `pastelerias` (`nombre`, `descripcion`, `activa`)
VALUES ('Pastelería Principal', 'Pastelería inicial del sistema.', true);

-- AlterTable usuarios
ALTER TABLE `usuarios` ADD COLUMN `pasteleria_id` INTEGER NULL;

-- Asignar la repostera existente (si hay) a la pastelería inicial
UPDATE `usuarios`
SET `pasteleria_id` = (SELECT `id` FROM `pastelerias` ORDER BY `id` ASC LIMIT 1)
WHERE `rol` = 'REPOSTERA'
ORDER BY `id` ASC
LIMIT 1;

-- AlterTable pedidos (nullable primero para migrar datos existentes)
ALTER TABLE `pedidos` ADD COLUMN `pasteleria_id` INTEGER NULL;
UPDATE `pedidos` SET `pasteleria_id` = (SELECT `id` FROM `pastelerias` ORDER BY `id` ASC LIMIT 1) WHERE `pasteleria_id` IS NULL;
ALTER TABLE `pedidos` MODIFY COLUMN `pasteleria_id` INTEGER NOT NULL;

-- AlterTable publicaciones (nullable primero para migrar datos existentes)
ALTER TABLE `publicaciones` ADD COLUMN `pasteleria_id` INTEGER NULL;
UPDATE `publicaciones` SET `pasteleria_id` = (SELECT `id` FROM `pastelerias` ORDER BY `id` ASC LIMIT 1) WHERE `pasteleria_id` IS NULL;
ALTER TABLE `publicaciones` MODIFY COLUMN `pasteleria_id` INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `usuarios_pasteleria_id_key` ON `usuarios`(`pasteleria_id`);
CREATE INDEX `pedidos_pasteleria_id_idx` ON `pedidos`(`pasteleria_id`);
CREATE INDEX `publicaciones_pasteleria_id_idx` ON `publicaciones`(`pasteleria_id`);

-- AddForeignKey
ALTER TABLE `usuarios` ADD CONSTRAINT `usuarios_pasteleria_id_fkey` FOREIGN KEY (`pasteleria_id`) REFERENCES `pastelerias`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `pedidos` ADD CONSTRAINT `pedidos_pasteleria_id_fkey` FOREIGN KEY (`pasteleria_id`) REFERENCES `pastelerias`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `publicaciones` ADD CONSTRAINT `publicaciones_pasteleria_id_fkey` FOREIGN KEY (`pasteleria_id`) REFERENCES `pastelerias`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
