-- ============================================================================
-- BASE DE DATOS: FUNERARIA NUEVA ESPAÑA (UNA SUCURSAL - NORMALIZADA 3FN)
-- MOTOR: PostgreSQL
-- NOMENCLATURA: Español (snake_case)
-- ============================================================================

BEGIN;

-- Cuentas de acceso separadas de los registros operativos del sistema.
CREATE TABLE usuarios_acceso (
    id_usuario      BIGSERIAL PRIMARY KEY,
    nombre          VARCHAR(120) NOT NULL,
    email           VARCHAR(254) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- BLOQUE A: TABLAS CATÁLOGO (TIPOS, CATEGORÍAS, ESTADOS Y UNIDADES)
-- ============================================================================

CREATE TABLE tipos_proveedor (
    id_tipo_proveedor   BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)  NOT NULL UNIQUE,
    nombre              VARCHAR(80)  NOT NULL UNIQUE,
    descripcion         TEXT,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE categorias_articulo (
    id_categoria_articulo BIGSERIAL PRIMARY KEY,
    codigo                VARCHAR(30)  NOT NULL UNIQUE,
    nombre                VARCHAR(80)  NOT NULL UNIQUE,
    descripcion           TEXT,
    activo                BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en             TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE unidades_medida (
    id_unidad_medida    BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(20)  NOT NULL UNIQUE,
    nombre              VARCHAR(60)  NOT NULL UNIQUE,
    abreviatura         VARCHAR(15)  NOT NULL,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE tipos_documento (
    id_tipo_documento   BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(20)  NOT NULL UNIQUE,
    nombre              VARCHAR(100) NOT NULL UNIQUE,
    aplica_compras      BOOLEAN      NOT NULL DEFAULT TRUE,
    aplica_ventas       BOOLEAN      NOT NULL DEFAULT TRUE,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE estados_servicio (
    id_estado_servicio  BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)  NOT NULL UNIQUE,
    nombre              VARCHAR(80)  NOT NULL UNIQUE,
    orden_flujo         SMALLINT     NOT NULL DEFAULT 1,
    es_final            BOOLEAN      NOT NULL DEFAULT FALSE,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE tipos_movimiento (
    id_tipo_movimiento  BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)  NOT NULL UNIQUE,
    nombre              VARCHAR(80)  NOT NULL UNIQUE,
    naturaleza          VARCHAR(10)  NOT NULL
                        CHECK (naturaleza IN ('ENTRADA', 'SALIDA', 'MIXTO')),
    es_sistema          BOOLEAN      NOT NULL DEFAULT FALSE,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE acciones_auditoria (
    id_accion_auditoria BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)  NOT NULL UNIQUE,
    nombre              VARCHAR(80)  NOT NULL UNIQUE,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- BLOQUE B: CATÁLOGOS PRINCIPALES DE NEGOCIO
-- ============================================================================

-- 1. PROVEEDORES (equivale a LISTA PROVEEDORES)
CREATE TABLE proveedores (
    id_proveedor        BIGSERIAL PRIMARY KEY,
    nrc                 VARCHAR(30)  NOT NULL UNIQUE,
    nombre              VARCHAR(180) NOT NULL,
    tipo_proveedor_id   BIGINT       NOT NULL REFERENCES tipos_proveedor(id_tipo_proveedor) ON DELETE RESTRICT,
    telefono            VARCHAR(40),
    correo              VARCHAR(120),
    direccion           TEXT,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    actualizado_en      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. ARTÍCULOS / PRODUCTOS (equivale a EXISTENCIAS)
CREATE TABLE articulos (
    id_articulo           BIGSERIAL PRIMARY KEY,
    codigo                VARCHAR(30)    NOT NULL UNIQUE,
    nombre                VARCHAR(180)   NOT NULL,
    categoria_articulo_id BIGINT         NOT NULL REFERENCES categorias_articulo(id_categoria_articulo) ON DELETE RESTRICT,
    unidad_medida_id      BIGINT         NOT NULL REFERENCES unidades_medida(id_unidad_medida) ON DELETE RESTRICT,
    costo_unitario        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (costo_unitario >= 0),
    precio_venta          NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (precio_venta >= 0),
    inventario_inicial    NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    existencia_actual     NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    stock_minimo          NUMERIC(12, 3) NOT NULL DEFAULT 1.000 CHECK (stock_minimo >= 0),
    es_retornable         BOOLEAN        NOT NULL DEFAULT FALSE,
    activo                BOOLEAN        NOT NULL DEFAULT TRUE,
    creado_en             TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    actualizado_en        TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 3. PAQUETES FUNERARIOS
CREATE TABLE paquetes (
    id_paquete          BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)    NOT NULL UNIQUE,
    nombre              VARCHAR(150)   NOT NULL,
    descripcion         TEXT,
    precio_total        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (precio_total >= 0),
    activo              BOOLEAN        NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE TABLE detalle_paquetes (
    id_detalle_paquete  BIGSERIAL PRIMARY KEY,
    paquete_id          BIGINT         NOT NULL REFERENCES paquetes(id_paquete) ON DELETE CASCADE,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    cantidad            NUMERIC(12, 3) NOT NULL CHECK (cantidad > 0),
    UNIQUE (paquete_id, articulo_id)
);

-- ============================================================================
-- BLOQUE C: OPERACIÓN (COMPRAS, SERVICIOS FUNERARIOS, VENTAS Y CONTEOS)
-- ============================================================================

-- 4. COMPRAS / ENTRADAS DE MERCADERÍA
CREATE TABLE compras (
    id_compra           BIGSERIAL PRIMARY KEY,
    tipo_documento_id   BIGINT         NOT NULL REFERENCES tipos_documento(id_tipo_documento) ON DELETE RESTRICT,
    numero_documento    VARCHAR(60)    NOT NULL,
    fecha_compra        DATE           NOT NULL,
    proveedor_id        BIGINT         NOT NULL REFERENCES proveedores(id_proveedor) ON DELETE RESTRICT,
    observaciones       TEXT,
    total_compra        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_compra >= 0),
    creado_en           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    UNIQUE (proveedor_id, tipo_documento_id, numero_documento)
);

CREATE TABLE detalle_compras (
    id_detalle_compra   BIGSERIAL PRIMARY KEY,
    compra_id           BIGINT         NOT NULL REFERENCES compras(id_compra) ON DELETE CASCADE,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    unidad_medida_id    BIGINT         NOT NULL REFERENCES unidades_medida(id_unidad_medida) ON DELETE RESTRICT,
    cantidad            NUMERIC(12, 3) NOT NULL CHECK (cantidad > 0),
    costo_unitario      NUMERIC(12, 2) NOT NULL CHECK (costo_unitario >= 0),
    subtotal            NUMERIC(12, 2) GENERATED ALWAYS AS (ROUND(cantidad * costo_unitario, 2)) STORED,
    notas               TEXT
);

-- 5. EXPEDIENTES DE SERVICIO FUNERARIO
CREATE TABLE servicios_funerarios (
    id_servicio_funerario BIGSERIAL PRIMARY KEY,
    codigo_servicio       VARCHAR(40)  NOT NULL UNIQUE,
    nombre_fallecido      VARCHAR(180) NOT NULL,
    nombre_responsable    VARCHAR(180) NOT NULL,
    telefono_contacto     VARCHAR(40),
    fecha_fallecimiento   DATE,
    fecha_velacion        DATE,
    lugar_velacion        VARCHAR(200),
    destino_final         VARCHAR(200),
    estado_servicio_id    BIGINT       NOT NULL REFERENCES estados_servicio(id_estado_servicio) ON DELETE RESTRICT,
    observaciones         TEXT,
    creado_en             TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 6. VENTAS / SALIDAS DE MERCADERÍA
CREATE TABLE ventas (
    id_venta            BIGSERIAL PRIMARY KEY,
    tipo_documento_id   BIGINT         NOT NULL REFERENCES tipos_documento(id_tipo_documento) ON DELETE RESTRICT,
    numero_documento    VARCHAR(60)    NOT NULL,
    fecha_venta         DATE           NOT NULL,
    cliente_nombre      VARCHAR(180),
    servicio_id         BIGINT         REFERENCES servicios_funerarios(id_servicio_funerario) ON DELETE SET NULL,
    observaciones       TEXT,
    total_venta         NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_venta >= 0),
    creado_en           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    UNIQUE (tipo_documento_id, numero_documento)
);

CREATE TABLE detalle_ventas (
    id_detalle_venta    BIGSERIAL PRIMARY KEY,
    venta_id            BIGINT         NOT NULL REFERENCES ventas(id_venta) ON DELETE CASCADE,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    unidad_medida_id    BIGINT         NOT NULL REFERENCES unidades_medida(id_unidad_medida) ON DELETE RESTRICT,
    cantidad            NUMERIC(12, 3) NOT NULL CHECK (cantidad > 0),
    precio_unitario     NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (precio_unitario >= 0),
    subtotal            NUMERIC(12, 2) GENERATED ALWAYS AS (ROUND(cantidad * precio_unitario, 2)) STORED
);

-- 7. CONTEOS FÍSICOS Y AJUSTES
CREATE TABLE conteos_fisicos (
    id_conteo_fisico    BIGSERIAL PRIMARY KEY,
    fecha_conteo        DATE         NOT NULL,
    responsable         VARCHAR(150),
    observaciones       TEXT,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE detalle_conteos_fisicos (
    id_detalle_conteo_fisico BIGSERIAL PRIMARY KEY,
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
    id_movimiento_inventario BIGSERIAL PRIMARY KEY,
    articulo_id         BIGINT         NOT NULL REFERENCES articulos(id_articulo) ON DELETE RESTRICT,
    tipo_movimiento_id  BIGINT         NOT NULL REFERENCES tipos_movimiento(id_tipo_movimiento) ON DELETE RESTRICT,
    fecha_movimiento    DATE           NOT NULL,
    cantidad_entrada    NUMERIC(12, 3) NOT NULL DEFAULT 0.000 CHECK (cantidad_entrada >= 0),
    cantidad_salida     NUMERIC(12, 3) NOT NULL DEFAULT 0.000 CHECK (cantidad_salida >= 0),
    costo_unitario      NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (costo_unitario >= 0),
    saldo_posterior     NUMERIC(12, 3) NOT NULL,
    referencia_tabla    VARCHAR(50),
    referencia_id       BIGINT,
    notas               TEXT,
    creado_en           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    -- Evita registrar entrada y salida positiva en la misma línea
    CHECK (NOT (cantidad_entrada > 0 AND cantidad_salida > 0))
);

-- 9. BITÁCORA DE AUDITORÍA
CREATE TABLE bitacora_auditoria (
    id_bitacora_auditoria BIGSERIAL PRIMARY KEY,
    tabla_afectada        VARCHAR(60)  NOT NULL,
    registro_id           BIGINT       NOT NULL,
    accion_auditoria_id   BIGINT       NOT NULL REFERENCES acciones_auditoria(id_accion_auditoria) ON DELETE RESTRICT,
    usuario_nombre        VARCHAR(120),
    datos_anteriores      JSONB,
    datos_nuevos          JSONB,
    ocurrido_en           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- BLOQUE D: ÍNDICES PARA CONSULTAS Y REPORTES
-- ============================================================================

CREATE INDEX idx_proveedores_tipo ON proveedores(tipo_proveedor_id);
CREATE INDEX idx_articulos_categoria ON articulos(categoria_articulo_id);
CREATE INDEX idx_articulos_unidad ON articulos(unidad_medida_id);

CREATE INDEX idx_compras_fecha ON compras(fecha_compra);
CREATE INDEX idx_compras_proveedor ON compras(proveedor_id);
CREATE INDEX idx_compras_tipo_doc ON compras(tipo_documento_id);
CREATE INDEX idx_detalle_compras_articulo ON detalle_compras(articulo_id);

CREATE INDEX idx_servicios_estado ON servicios_funerarios(estado_servicio_id);

CREATE INDEX idx_ventas_fecha ON ventas(fecha_venta);
CREATE INDEX idx_ventas_servicio ON ventas(servicio_id);
CREATE INDEX idx_ventas_tipo_doc ON ventas(tipo_documento_id);
CREATE INDEX idx_detalle_ventas_articulo ON detalle_ventas(articulo_id);

CREATE INDEX idx_movimientos_articulo_fecha ON movimientos_inventario(articulo_id, fecha_movimiento);
CREATE INDEX idx_movimientos_tipo ON movimientos_inventario(tipo_movimiento_id);
CREATE INDEX idx_conteos_fecha ON conteos_fisicos(fecha_conteo);
CREATE INDEX idx_bitacora_tabla_fecha ON bitacora_auditoria(tabla_afectada, ocurrido_en);

-- ============================================================================
-- BLOQUE E: VISTA RESUMEN DE EXISTENCIAS (EQUIVALENTE A EXISTENCIAS EN EXCEL)
-- ============================================================================

CREATE OR REPLACE VIEW vista_resumen_existencias AS
SELECT
    a.id_articulo,
    a.codigo,
    a.nombre AS articulo,
    ca.nombre AS categoria,
    um.nombre AS unidad_medida,
    um.abreviatura AS unidad_abrev,
    a.costo_unitario,
    a.inventario_inicial,
    COALESCE(SUM(m.cantidad_entrada) FILTER (WHERE tm.codigo = 'COMPRA'), 0) AS entradas,
    COALESCE(SUM(m.cantidad_salida)  FILTER (WHERE tm.codigo = 'VENTA'), 0)  AS salidas,
    a.existencia_actual AS existencia,
    ROUND(a.existencia_actual * a.costo_unitario, 2) AS valor_total_dolares,
    a.stock_minimo,
    (a.existencia_actual <= a.stock_minimo) AS alerta_stock_bajo
FROM articulos a
INNER JOIN categorias_articulo ca ON ca.id_categoria_articulo = a.categoria_articulo_id
INNER JOIN unidades_medida um     ON um.id_unidad_medida = a.unidad_medida_id
LEFT JOIN movimientos_inventario m ON m.articulo_id = a.id_articulo
LEFT JOIN tipos_movimiento tm      ON tm.id_tipo_movimiento = m.tipo_movimiento_id
WHERE a.activo = TRUE
GROUP BY
    a.id_articulo, a.codigo, a.nombre, ca.nombre, um.nombre, um.abreviatura,
    a.costo_unitario, a.inventario_inicial, a.existencia_actual, a.stock_minimo;

-- ============================================================================
-- BLOQUE F: DATOS SEMILLA INICIALES PARA LOS CATÁLOGOS
-- ============================================================================

INSERT INTO tipos_proveedor (codigo, nombre, descripcion) VALUES
    ('LOCAL',      'Local',      'Proveedor ubicado dentro del país/zona local'),
    ('NACIONAL',   'Nacional',   'Proveedor a nivel nacional'),
    ('EXTRANJERO', 'Extranjero', 'Proveedor de importación')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO categorias_articulo (codigo, nombre, descripcion) VALUES
    ('ATAUD',             'Ataúd',             'Ataúdes y cofres funerarios'),
    ('URNA',              'Urna',              'Urnas para cenizas'),
    ('INSUMO',            'Insumo',            'Consumibles (candelas, flores, preparación, etc.)'),
    ('EQUIPO_RETORNABLE', 'Equipo Retornable', 'Equipo de velación y mobiliario reutilizable'),
    ('OTRO',              'Otro',              'Otros artículos varios')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO unidades_medida (codigo, nombre, abreviatura) VALUES
    ('UNIDAD',   'Unidad',   'UND'),
    ('CAJA',     'Caja',     'CJA'),
    ('PAQUETE',  'Paquete',  'PAQ'),
    ('SERVICIO', 'Servicio', 'SRV')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO tipos_documento (codigo, nombre, aplica_compras, aplica_ventas) VALUES
    ('CCF',        'Comprobante de Crédito Fiscal', TRUE,  TRUE),
    ('FCF',        'Factura Consumidor Final',      TRUE,  TRUE),
    ('FSE',        'Factura de Sujeto Excluido',    TRUE,  FALSE),
    ('NOTA_ENVIO', 'Nota de Envío',                 TRUE,  TRUE),
    ('OTRO',       'Otro Documento',                TRUE,  TRUE)
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO estados_servicio (codigo, nombre, orden_flujo, es_final) VALUES
    ('ACTIVO',     'Activo',     1, FALSE),
    ('COMPLETADO', 'Completado', 2, TRUE),
    ('CANCELADO',  'Cancelado',  3, TRUE)
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO tipos_movimiento (codigo, nombre, naturaleza, es_sistema) VALUES
    ('INVENTARIO_INICIAL', 'Inventario Inicial',  'ENTRADA', TRUE),
    ('COMPRA',             'Compra de Mercadería','ENTRADA', TRUE),
    ('VENTA',              'Venta / Salida',      'SALIDA',  TRUE),
    ('AJUSTE_CONTEO',      'Ajuste por Conteo',   'MIXTO',   TRUE),
    ('DEVOLUCION',         'Devolución',          'MIXTO',   FALSE)
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO acciones_auditoria (codigo, nombre) VALUES
    ('INSERTAR',   'Insertar'),
    ('ACTUALIZAR', 'Actualizar'),
    ('ELIMINAR',   'Eliminar'),
    ('ANULAR',     'Anular')
ON CONFLICT (codigo) DO NOTHING;

COMMIT;