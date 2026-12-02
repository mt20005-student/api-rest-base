-- ============================================================================
-- BASE DE DATOS: FUNERARIA NUEVA ESPAÑA (UNA SUCURSAL)
-- MOTOR: PostgreSQL
-- NOMENCLATURA: Español (snake_case)
-- ============================================================================

BEGIN;

-- 1. CATÁLOGO DE PROVEEDORES (equivale a LISTA PROVEEDORES)
CREATE TABLE proveedores (
    id_proveedor                  BIGSERIAL PRIMARY KEY,
    nrc                 VARCHAR(30)  NOT NULL UNIQUE,
    nombre              VARCHAR(180) NOT NULL,
    tipo_proveedor      VARCHAR(30)  NOT NULL DEFAULT 'LOCAL'
                        CHECK (tipo_proveedor IN ('LOCAL', 'NACIONAL', 'EXTRANJERO')),
    telefono            VARCHAR(40),
    correo              VARCHAR(120),
    direccion           TEXT,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    actualizado_en      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. CATÁLOGO DE ARTÍCULOS / PRODUCTOS (equivale a EXISTENCIAS: AT001..AT006, etc.)
CREATE TABLE articulos (
    id_articulo                  BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)    NOT NULL UNIQUE,
    nombre              VARCHAR(180)   NOT NULL,
    categoria           VARCHAR(50)    NOT NULL DEFAULT 'ATAUD'
                        CHECK (categoria IN ('ATAUD', 'URNA', 'INSUMO', 'EQUIPO_RETORNABLE', 'OTRO')),
    unidad_medida       VARCHAR(30)    NOT NULL DEFAULT 'UNIDAD',
    costo_unitario      NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (costo_unitario >= 0),
    precio_venta        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (precio_venta >= 0),
    inventario_inicial  NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    existencia_actual   NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    stock_minimo        NUMERIC(12, 3) NOT NULL DEFAULT 1.000 CHECK (stock_minimo >= 0),
    es_retornable       BOOLEAN        NOT NULL DEFAULT FALSE,
    activo              BOOLEAN        NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    actualizado_en      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 3. PAQUETES FUNERARIOS (opcional para agrupar ataúd, traslados, velación, etc.)
CREATE TABLE paquetes (
    id_paquete                  BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)    NOT NULL UNIQUE,
    nombre              VARCHAR(150)   NOT NULL,
    descripcion         TEXT,
    precio_total        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (precio_total >= 0),
    activo              BOOLEAN        NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE TABLE detalle_paquetes (
    id_detalle_paquete                  BIGSERIAL PRIMARY KEY,
    paquete_id          BIGINT         NOT NULL REFERENCES paquetes(id_paquete) ON DELETE CASCADE,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    cantidad            NUMERIC(12, 3) NOT NULL CHECK (cantidad > 0),
    UNIQUE (paquete_id, articulo_id)
);

-- 4. COMPRAS / ENTRADAS DE MERCADERÍA (equivale a COMPRAS)
CREATE TABLE compras (
    id_compra                  BIGSERIAL PRIMARY KEY,
    numero_ccf          VARCHAR(60)  NOT NULL,
    fecha_compra        DATE         NOT NULL,
    proveedor_id        BIGINT       NOT NULL REFERENCES proveedores(id_proveedor) ON DELETE RESTRICT,
    tipo_proveedor      VARCHAR(30)  NOT NULL DEFAULT 'LOCAL',
    observaciones       TEXT,
    total_compra        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_compra >= 0),
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE detalle_compras (
    id_detalle_compra                  BIGSERIAL PRIMARY KEY,
    compra_id           BIGINT         NOT NULL REFERENCES compras(id_compra) ON DELETE CASCADE,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    unidad_medida       VARCHAR(30)    NOT NULL DEFAULT 'UNIDAD',
    cantidad            NUMERIC(12, 3) NOT NULL CHECK (cantidad > 0),
    costo_unitario      NUMERIC(12, 2) NOT NULL CHECK (costo_unitario >= 0),
    subtotal            NUMERIC(12, 2) GENERATED ALWAYS AS (ROUND(cantidad * costo_unitario, 2)) STORED,
    notas               TEXT
);

-- 5. EXPEDIENTE DE SERVICIO FUNERARIO (vincula el servicio con la venta/salida)
CREATE TABLE servicios_funerarios (
    id_servicio_funerario                  BIGSERIAL PRIMARY KEY,
    codigo_servicio     VARCHAR(40)  NOT NULL UNIQUE,
    nombre_fallecido    VARCHAR(180) NOT NULL,
    nombre_responsable  VARCHAR(180) NOT NULL,
    telefono_contacto   VARCHAR(40),
    fecha_fallecimiento DATE,
    fecha_velacion      DATE,
    lugar_velacion      VARCHAR(200),
    destino_final       VARCHAR(200),
    estado              VARCHAR(30)  NOT NULL DEFAULT 'ACTIVO'
                        CHECK (estado IN ('ACTIVO', 'COMPLETADO', 'CANCELADO')),
    observaciones       TEXT,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 6. VENTAS / SALIDAS DE MERCADERÍA (equivale a VTA. FACTURA: CCF o FCF)
CREATE TABLE ventas (
    id_venta                  BIGSERIAL PRIMARY KEY,
    numero_documento    VARCHAR(60)    NOT NULL,
    tipo_documento      VARCHAR(10)    NOT NULL DEFAULT 'FCF'
                        CHECK (tipo_documento IN ('CCF', 'FCF', 'NOTA_ENVIO', 'OTRO')),
    fecha_venta         DATE           NOT NULL,
    cliente_nombre      VARCHAR(180),
    servicio_id         BIGINT         REFERENCES servicios_funerarios(id_servicio_funerario) ON DELETE SET NULL,
    observaciones       TEXT,
    total_venta         NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_venta >= 0),
    creado_en           TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE TABLE detalle_ventas (
    id_detalle_venta                  BIGSERIAL PRIMARY KEY,
    venta_id            BIGINT         NOT NULL REFERENCES ventas(id_venta) ON DELETE CASCADE,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    unidad_medida       VARCHAR(30)    NOT NULL DEFAULT 'UNIDAD',
    cantidad            NUMERIC(12, 3) NOT NULL CHECK (cantidad > 0),
    precio_unitario     NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (precio_unitario >= 0),
    subtotal            NUMERIC(12, 2) GENERATED ALWAYS AS (ROUND(cantidad * precio_unitario, 2)) STORED
);

-- 7. CONTEOS FÍSICOS Y AJUSTES DE INVENTARIO (equivale a TOTAL CONTEO FISICO / DIFERENCIA)
CREATE TABLE conteos_fisicos (
    id_conteo_fisico                  BIGSERIAL PRIMARY KEY,
    fecha_conteo        DATE         NOT NULL,
    responsable         VARCHAR(150),
    observaciones       TEXT,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE detalle_conteos_fisicos (
    id_detalle_conteo_fisico                  BIGSERIAL PRIMARY KEY,
    conteo_id           BIGINT         NOT NULL REFERENCES conteos_fisicos(id_conteo_fisico) ON DELETE CASCADE,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    existencia_sistema  NUMERIC(12, 3) NOT NULL,
    conteo_fisico       NUMERIC(12, 3) NOT NULL CHECK (conteo_fisico >= 0),
    diferencia          NUMERIC(12, 3) GENERATED ALWAYS AS (conteo_fisico - existencia_sistema) STORED,
    ajuste_aplicado     BOOLEAN        NOT NULL DEFAULT FALSE,
    motivo_diferencia   TEXT,
    UNIQUE (conteo_id, articulo_id)
);

-- 8. KARDEX / MOVIMIENTOS AUDITABLES DE INVENTARIO
CREATE TABLE movimientos_inventario (
    id_movimiento_inventario                  BIGSERIAL PRIMARY KEY,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    fecha_movimiento    DATE           NOT NULL,
    tipo_movimiento     VARCHAR(25)    NOT NULL
                        CHECK (tipo_movimiento IN ('INVENTARIO_INICIAL', 'COMPRA', 'VENTA', 'AJUSTE_CONTEO', 'DEVOLUCION')),
    cantidad_entrada    NUMERIC(12, 3) NOT NULL DEFAULT 0.000 CHECK (cantidad_entrada >= 0),
    cantidad_salida     NUMERIC(12, 3) NOT NULL DEFAULT 0.000 CHECK (cantidad_salida >= 0),
    costo_unitario      NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (costo_unitario >= 0),
    saldo_posterior     NUMERIC(12, 3) NOT NULL,
    referencia_tabla    VARCHAR(50),
    referencia_id       BIGINT,
    notas               TEXT,
    creado_en           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CHECK (
        (cantidad_entrada > 0 AND cantidad_salida = 0) OR
        (cantidad_salida > 0 AND cantidad_entrada = 0) OR
        (tipo_movimiento = 'INVENTARIO_INICIAL')
    )
);

-- 9. BITÁCORA DE AUDITORÍA
CREATE TABLE bitacora_auditoria (
    id_bitacora_auditoria                  BIGSERIAL PRIMARY KEY,
    tabla_afectada      VARCHAR(60)  NOT NULL,
    registro_id         BIGINT       NOT NULL,
    accion              VARCHAR(20)  NOT NULL CHECK (accion IN ('INSERTAR', 'ACTUALIZAR', 'ELIMINAR')),
    usuario_nombre      VARCHAR(120),
    datos_anteriores    JSONB,
    datos_nuevos        JSONB,
    ocurrido_en         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ÍNDICES PARA CONSULTAS Y REPORTES
CREATE INDEX idx_compras_fecha ON compras(fecha_compra);
CREATE INDEX idx_compras_proveedor ON compras(proveedor_id);
CREATE INDEX idx_detalle_compras_articulo ON detalle_compras(articulo_id);

CREATE INDEX idx_ventas_fecha ON ventas(fecha_venta);
CREATE INDEX idx_ventas_servicio ON ventas(servicio_id);
CREATE INDEX idx_detalle_ventas_articulo ON detalle_ventas(articulo_id);

CREATE INDEX idx_movimientos_articulo_fecha ON movimientos_inventario(articulo_id, fecha_movimiento);
CREATE INDEX idx_conteos_fecha ON conteos_fisicos(fecha_conteo);

-- VISTA RESUMEN DE EXISTENCIAS Y VALORACIÓN (similar a EXISTENCIAS en Excel)
CREATE OR REPLACE VIEW vista_resumen_existencias AS
SELECT
    a.id_articulo,
    a.codigo,
    a.nombre AS articulo,
    a.unidad_medida,
    a.costo_unitario,
    a.inventario_inicial,
    COALESCE(SUM(m.cantidad_entrada) FILTER (WHERE m.tipo_movimiento = 'COMPRA'), 0) AS entradas,
    COALESCE(SUM(m.cantidad_salida)  FILTER (WHERE m.tipo_movimiento = 'VENTA'), 0)  AS salidas,
    a.existencia_actual AS existencia,
    ROUND(a.existencia_actual * a.costo_unitario, 2) AS valor_total_dolares,
    a.stock_minimo,
    (a.existencia_actual <= a.stock_minimo) AS alerta_stock_bajo
FROM articulos a
LEFT JOIN movimientos_inventario m ON m.articulo_id = a.id_articulo
WHERE a.activo = TRUE
GROUP BY
    a.id_articulo, a.codigo, a.nombre, a.unidad_medida,
    a.costo_unitario, a.inventario_inicial, a.existencia_actual, a.stock_minimo;

COMMIT;