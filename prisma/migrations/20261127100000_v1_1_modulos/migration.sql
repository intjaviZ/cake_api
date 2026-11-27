-- AlterTable
ALTER TABLE `pedidos` ADD COLUMN `fecha_cotizacion` DATETIME(3) NULL,
    ADD COLUMN `notas_cotizacion` TEXT NULL,
    ADD COLUMN `tipo_entrega` ENUM('RECOGER_EN_LOCAL', 'DOMICILIO') NOT NULL DEFAULT 'RECOGER_EN_LOCAL',
    MODIFY `estado` ENUM('PENDIENTE_PRECIO', 'COTIZADO', 'ORDENADO', 'PAGADO', 'ENTREGADO', 'CANCELADO') NOT NULL DEFAULT 'ORDENADO',
    MODIFY `total_estimado` DECIMAL(10, 2) NULL;

-- AlterTable
ALTER TABLE `items_pedido` ADD COLUMN `imagen_referencia_id` INTEGER NULL,
    ADD COLUMN `publicacion_id` INTEGER NULL,
    MODIFY `color_primario` VARCHAR(30) NULL,
    MODIFY `color_secundario` VARCHAR(30) NULL,
    MODIFY `precio_unitario` DECIMAL(10, 2) NULL;

-- CreateTable
CREATE TABLE `direcciones_entrega` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pedido_id` INTEGER NOT NULL,
    `direccion` VARCHAR(200) NOT NULL,
    `referencias` VARCHAR(200) NULL,
    `latitud` DECIMAL(10, 7) NULL,
    `longitud` DECIMAL(10, 7) NULL,

    UNIQUE INDEX `direcciones_entrega_pedido_id_key`(`pedido_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `imagenes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `proposito` ENUM('REFERENCIA_PEDIDO', 'PUBLICACION') NOT NULL,
    `ruta_archivo` VARCHAR(255) NOT NULL,
    `tipo_mime` VARCHAR(50) NOT NULL,
    `tamano_bytes` INTEGER NOT NULL,
    `fecha_subida` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `imagenes_usuario_id_idx`(`usuario_id`),
    INDEX `imagenes_proposito_idx`(`proposito`),
    INDEX `imagenes_fecha_subida_idx`(`fecha_subida`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `publicaciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(80) NOT NULL,
    `descripcion` VARCHAR(500) NOT NULL,
    `imagen_id` INTEGER NOT NULL,
    `sabor_id` INTEGER NOT NULL,
    `precio_base_porcion` DECIMAL(10, 2) NOT NULL,
    `activa` BOOLEAN NOT NULL DEFAULT true,
    `fecha_publicacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `publicaciones_imagen_id_key`(`imagen_id`),
    INDEX `publicaciones_sabor_id_idx`(`sabor_id`),
    INDEX `publicaciones_activa_idx`(`activa`),
    INDEX `publicaciones_fecha_publicacion_idx`(`fecha_publicacion`),
    INDEX `publicaciones_precio_base_porcion_idx`(`precio_base_porcion`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `pedidos_tipo_entrega_idx` ON `pedidos`(`tipo_entrega`);

-- CreateIndex
CREATE UNIQUE INDEX `items_pedido_imagen_referencia_id_key` ON `items_pedido`(`imagen_referencia_id`);

-- CreateIndex
CREATE INDEX `items_pedido_pedido_id_idx` ON `items_pedido`(`pedido_id`);

-- CreateIndex
CREATE INDEX `items_pedido_pastel_catalogo_id_idx` ON `items_pedido`(`pastel_catalogo_id`);

-- CreateIndex
CREATE INDEX `items_pedido_relleno_id_idx` ON `items_pedido`(`relleno_id`);

-- CreateIndex
CREATE INDEX `items_pedido_publicacion_id_idx` ON `items_pedido`(`publicacion_id`);

-- CreateIndex
CREATE INDEX `distribuciones_torta_item_pedido_id_idx` ON `distribuciones_torta`(`item_pedido_id`);

-- AddForeignKey
ALTER TABLE `direcciones_entrega` ADD CONSTRAINT `direcciones_entrega_pedido_id_fkey` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `imagenes` ADD CONSTRAINT `imagenes_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `publicaciones` ADD CONSTRAINT `publicaciones_imagen_id_fkey` FOREIGN KEY (`imagen_id`) REFERENCES `imagenes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `publicaciones` ADD CONSTRAINT `publicaciones_sabor_id_fkey` FOREIGN KEY (`sabor_id`) REFERENCES `pasteles_catalogo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `items_pedido` ADD CONSTRAINT `items_pedido_publicacion_id_fkey` FOREIGN KEY (`publicacion_id`) REFERENCES `publicaciones`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `items_pedido` ADD CONSTRAINT `items_pedido_imagen_referencia_id_fkey` FOREIGN KEY (`imagen_referencia_id`) REFERENCES `imagenes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
