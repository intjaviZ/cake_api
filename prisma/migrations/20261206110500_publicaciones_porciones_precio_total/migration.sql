-- AlterTable publicaciones: agregar porciones y precio_total
ALTER TABLE `publicaciones`
    ADD COLUMN `porciones` INTEGER NOT NULL DEFAULT 10,
    ADD COLUMN `precio_total` DECIMAL(10, 2) NULL;

-- Calcular precio_total para publicaciones existentes (precio_base_porcion * porciones)
UPDATE `publicaciones`
SET `precio_total` = ROUND(`precio_base_porcion` * `porciones`, 2)
WHERE `precio_total` IS NULL;

ALTER TABLE `publicaciones`
    MODIFY COLUMN `precio_total` DECIMAL(10, 2) NOT NULL;

-- CreateIndex
CREATE INDEX `publicaciones_precio_total_idx` ON `publicaciones`(`precio_total`);
