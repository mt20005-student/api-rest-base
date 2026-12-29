/**
 * Backend de demostración en memoria.
 *
 * Implementa el mismo contrato REST que el API Rust (`/api/v1`) para que el
 * frontend sea funcional en el preview de v0 sin base de datos. En cuanto se
 * define `RUST_API_URL`, el proxy de `app/api/v1/[...path]/route.ts` deja de
 * usar este módulo y reenvía todas las peticiones al servidor Rust real.
 */

export interface MockResult {
  status: number;
  body?: unknown;
}

class MockError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Row = Record<string, any>;

interface MockDatabase {
  seq: Record<string, number>;
  tables: Record<string, Row[]>;
}

const GLOBAL_KEY = "__funeraria_mock_db__";

const ID_FIELDS: Record<string, string> = {
  tipos_proveedor: "id_tipo_proveedor",
  categorias_articulo: "id_categoria_articulo",
  unidades_medida: "id_unidad_medida",
  tipos_documento: "id_tipo_documento",
  estados_servicio: "id_estado_servicio",
  tipos_movimiento: "id_tipo_movimiento",
  acciones_auditoria: "id_accion_auditoria",
  proveedores: "id_proveedor",
  articulos: "id_articulo",
  paquetes: "id_paquete",
  paquetes_detalles: "id_detalle_paquete",
  compras: "id_compra",
  compras_detalles: "id_detalle_compra",
  ventas: "id_venta",
  ventas_detalles: "id_detalle_venta",
  servicios_funerarios: "id_servicio_funerario",
  conteos_fisicos: "id_conteo_fisico",
  conteos_detalles: "id_detalle_conteo_fisico",
  movimientos_inventario: "id_movimiento_inventario",
  bitacora_auditoria: "id_bitacora_auditoria",
  users: "id",
};

/* --------------------------------- Helpers --------------------------------- */

const pad2 = (value: number) => String(value).padStart(2, "0");

function isoNow() {
  return new Date().toISOString();
}

function dateOffset(days: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function isoOffset(days: number, hour = 10, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function today() {
  return dateOffset(0);
}

function num(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function money(value: unknown) {
  return round2(num(value)).toFixed(2);
}

function qty(value: unknown) {
  return String(Math.round((num(value) + Number.EPSILON) * 1000) / 1000);
}

function requireString(value: unknown, label: string, max = 250) {
  if (typeof value !== "string" || !value.trim()) {
    throw new MockError(400, `${label} es obligatorio`);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw new MockError(400, `${label} no puede superar ${max} caracteres`);
  }
  return trimmed;
}

function optionalString(value: unknown) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed ? trimmed : null;
}

function requireId(value: unknown, label: string) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new MockError(400, `${label} es obligatorio`);
  }
  return parsed;
}

function optionalId(value: unknown) {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function toBool(value: unknown, fallback = false) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return ["true", "1", "si", "sí"].includes(value.toLowerCase());
  return Boolean(value);
}

function validateDate(value: unknown, label: string, allowFuture = false) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new MockError(400, `${label} debe tener el formato YYYY-MM-DD`);
  }
  if (!allowFuture && value > today()) {
    throw new MockError(400, `${label} no puede ser una fecha futura`);
  }
  return value;
}

function table(db: MockDatabase, name: string): Row[] {
  if (!db.tables[name]) db.tables[name] = [];
  return db.tables[name];
}

function idField(name: string) {
  return ID_FIELDS[name] ?? "id";
}

function nextId(db: MockDatabase, name: string) {
  db.seq[name] = (db.seq[name] ?? 0) + 1;
  return db.seq[name];
}

function insertRow(db: MockDatabase, name: string, values: Row): Row {
  const row: Row = { [idField(name)]: nextId(db, name), ...values };
  table(db, name).push(row);
  return row;
}

function findRow(db: MockDatabase, name: string, id: number): Row | undefined {
  return table(db, name).find((row) => row[idField(name)] === id);
}

function getRow(db: MockDatabase, name: string, id: unknown, label: string): Row {
  const parsed = Number(id);
  const row = Number.isFinite(parsed) ? findRow(db, name, parsed) : undefined;
  if (!row) throw new MockError(404, `${label} con id ${String(id)} no encontrado`);
  return row;
}

function getCatalogByCode(db: MockDatabase, name: string, codigo: string) {
  return table(db, name).find((row) => row.codigo === codigo);
}

function pageSegments(segments: string[]) {
  return segments.filter(Boolean);
}

function parseIdSegment(value: string, label: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new MockError(404, `${label} no encontrado`);
  }
  return id;
}

/* ------------------------------ Reglas de negocio --------------------------- */

function registrarBitacora(
  db: MockDatabase,
  tabla: string,
  registroId: number,
  accionCodigo: string,
  datosNuevos: unknown,
  options?: { usuario?: string; datosAnteriores?: unknown; ocurridoEn?: string },
) {
  const accion = getCatalogByCode(db, "acciones_auditoria", accionCodigo);
  insertRow(db, "bitacora_auditoria", {
    tabla_afectada: tabla,
    registro_id: registroId,
    accion_auditoria_id: accion?.id_accion_auditoria ?? 1,
    usuario_nombre: options?.usuario ?? "Sistema",
    datos_anteriores: options?.datosAnteriores ?? null,
    datos_nuevos: datosNuevos ?? null,
    ocurrido_en: options?.ocurridoEn ?? isoNow(),
  });
}

function tipoMovimientoId(db: MockDatabase, codigo: string) {
  return getCatalogByCode(db, "tipos_movimiento", codigo)?.id_tipo_movimiento ?? 1;
}

function registrarMovimiento(
  db: MockDatabase,
  input: {
    articulo_id: number;
    tipo_movimiento_id?: number;
    fecha_movimiento?: string;
    cantidad_entrada: number;
    cantidad_salida: number;
    costo_unitario: number;
    referencia_tabla?: string | null;
    referencia_id?: number | null;
    notas?: string | null;
    createdWhen?: string;
  },
): Row {
  const articulo = getRow(db, "articulos", input.articulo_id, "Artículo");
  const nuevoSaldo = num(articulo.existencia_actual) + input.cantidad_entrada - input.cantidad_salida;
  if (nuevoSaldo < 0) {
    throw new MockError(
      409,
      `Stock insuficiente para "${articulo.nombre}": disponible ${qty(articulo.existencia_actual)}`,
    );
  }
  articulo.existencia_actual = qty(nuevoSaldo);
  articulo.actualizado_en = input.createdWhen ?? isoNow();

  return insertRow(db, "movimientos_inventario", {
    articulo_id: input.articulo_id,
    tipo_movimiento_id: input.tipo_movimiento_id ?? tipoMovimientoId(db, "AJUSTE_CONTEO"),
    fecha_movimiento: input.fecha_movimiento ?? today(),
    cantidad_entrada: qty(input.cantidad_entrada),
    cantidad_salida: qty(input.cantidad_salida),
    costo_unitario: money(input.costo_unitario),
    saldo_posterior: qty(nuevoSaldo),
    referencia_tabla: input.referencia_tabla ?? null,
    referencia_id: input.referencia_id ?? null,
    notas: input.notas ?? null,
    creado_en: input.createdWhen ?? isoNow(),
  });
}

function crearCompraCore(db: MockDatabase, payload: Row, when?: string): Row {
  const tipoDocumento = getRow(
    db,
    "tipos_documento",
    requireId(payload.tipo_documento_id, "El tipo de documento"),
    "Tipo de documento",
  );
  const proveedor = getRow(
    db,
    "proveedores",
    requireId(payload.proveedor_id, "El proveedor"),
    "Proveedor",
  );
  const numero = requireString(payload.numero_documento, "El número de documento", 60);
  const fecha = validateDate(payload.fecha_compra ?? today(), "La fecha de compra");

  const rawDetalles: Row[] = Array.isArray(payload.detalles) ? payload.detalles : [];
  let total = 0;

  const lineas = rawDetalles.map((item) => {
    const articulo = getRow(db, "articulos", item.articulo_id, "Artículo");
    const unidad = getRow(
      db,
      "unidades_medida",
      item.unidad_medida_id ?? articulo.unidad_medida_id,
      "Unidad de medida",
    );
    const cantidad = num(item.cantidad);
    if (cantidad <= 0) {
      throw new MockError(400, "La cantidad de cada detalle debe ser mayor a cero");
    }
    const costo = num(item.costo_unitario);
    if (costo < 0) {
      throw new MockError(400, "El costo unitario no puede ser negativo");
    }
    const subtotal = round2(cantidad * costo);
    total += subtotal;
    return { articulo, unidad, cantidad, costo, subtotal, notas: optionalString(item.notas) };
  });

  if (lineas.length === 0) {
    total = num(payload.total_compra);
    if (total < 0) throw new MockError(400, "El total de la compra no puede ser negativo");
  }
  total = round2(total);

  const compra = insertRow(db, "compras", {
    tipo_documento_id: tipoDocumento.id_tipo_documento,
    numero_documento: numero,
    fecha_compra: fecha,
    proveedor_id: proveedor.id_proveedor,
    observaciones: optionalString(payload.observaciones),
    total_compra: money(total),
    creado_en: when ?? isoNow(),
  });

  const detalles = lineas.map((linea) => {
    const detalle = insertRow(db, "compras_detalles", {
      compra_id: compra.id_compra,
      articulo_id: linea.articulo.id_articulo,
      unidad_medida_id: linea.unidad.id_unidad_medida,
      cantidad: qty(linea.cantidad),
      costo_unitario: money(linea.costo),
      subtotal: money(linea.subtotal),
      notas: linea.notas,
    });
    registrarMovimiento(db, {
      articulo_id: linea.articulo.id_articulo,
      tipo_movimiento_id: tipoMovimientoId(db, "COMPRA"),
      fecha_movimiento: fecha,
      cantidad_entrada: linea.cantidad,
      cantidad_salida: 0,
      costo_unitario: linea.costo,
      referencia_tabla: "compras",
      referencia_id: compra.id_compra,
      notas: `Compra ${numero}`,
      createdWhen: when,
    });
    return detalle;
  });

  registrarBitacora(db, "compras", compra.id_compra, "INSERTAR", compra, {
    ocurridoEn: when ?? isoNow(),
  });

  return { compra, detalles };
}

function crearVentaCore(db: MockDatabase, payload: Row, when?: string): Row {
  const tipoDocumento = getRow(
    db,
    "tipos_documento",
    requireId(payload.tipo_documento_id, "El tipo de documento"),
    "Tipo de documento",
  );
  const numero = requireString(payload.numero_documento, "El número de documento", 60);
  const fecha = validateDate(payload.fecha_venta ?? today(), "La fecha de venta");
  const servicioId = optionalId(payload.servicio_id);
  if (servicioId) getRow(db, "servicios_funerarios", servicioId, "Servicio funerario");

  const rawDetalles: Row[] = Array.isArray(payload.detalles) ? payload.detalles : [];
  if (rawDetalles.length === 0) {
    throw new MockError(400, "La venta debe incluir al menos un detalle");
  }

  const demandaPorArticulo = new Map<number, number>();
  let total = 0;

  const lineas = rawDetalles.map((item) => {
    const articulo = getRow(db, "articulos", item.articulo_id, "Artículo");
    const unidad = getRow(
      db,
      "unidades_medida",
      item.unidad_medida_id ?? articulo.unidad_medida_id,
      "Unidad de medida",
    );
    const cantidad = num(item.cantidad);
    if (cantidad <= 0) {
      throw new MockError(400, "La cantidad de cada detalle debe ser mayor a cero");
    }
    const precio = num(item.precio_unitario);
    if (precio < 0) {
      throw new MockError(400, "El precio unitario no puede ser negativo");
    }
    const demanda = (demandaPorArticulo.get(articulo.id_articulo) ?? 0) + cantidad;
    const disponible = num(articulo.existencia_actual);
    if (demanda > disponible) {
      throw new MockError(
        409,
        `Stock insuficiente para "${articulo.nombre}": disponible ${qty(disponible)}, solicitado ${qty(demanda)}`,
      );
    }
    demandaPorArticulo.set(articulo.id_articulo, demanda);
    const subtotal = round2(cantidad * precio);
    total += subtotal;
    return { articulo, unidad, cantidad, precio, subtotal };
  });

  total = round2(total);

  const venta = insertRow(db, "ventas", {
    tipo_documento_id: tipoDocumento.id_tipo_documento,
    numero_documento: numero,
    fecha_venta: fecha,
    cliente_nombre: optionalString(payload.cliente_nombre),
    servicio_id: servicioId,
    observaciones: optionalString(payload.observaciones),
    total_venta: money(total),
    creado_en: when ?? isoNow(),
  });

  const detalles = lineas.map((linea) => {
    const detalle = insertRow(db, "ventas_detalles", {
      venta_id: venta.id_venta,
      articulo_id: linea.articulo.id_articulo,
      unidad_medida_id: linea.unidad.id_unidad_medida,
      cantidad: qty(linea.cantidad),
      precio_unitario: money(linea.precio),
      subtotal: money(linea.subtotal),
    });
    registrarMovimiento(db, {
      articulo_id: linea.articulo.id_articulo,
      tipo_movimiento_id: tipoMovimientoId(db, "VENTA"),
      fecha_movimiento: fecha,
      cantidad_entrada: 0,
      cantidad_salida: linea.cantidad,
      costo_unitario: num(linea.articulo.costo_unitario),
      referencia_tabla: "ventas",
      referencia_id: venta.id_venta,
      notas: `Venta ${numero}`,
      createdWhen: when,
    });
    return detalle;
  });

  registrarBitacora(db, "ventas", venta.id_venta, "INSERTAR", venta, {
    ocurridoEn: when ?? isoNow(),
  });

  return { venta, detalles };
}

function crearConteoCore(db: MockDatabase, payload: Row, when?: string): Row {
  const fecha = validateDate(payload.fecha_conteo ?? today(), "La fecha de conteo");
  const rawDetalles: Row[] = Array.isArray(payload.detalles) ? payload.detalles : [];
  if (rawDetalles.length === 0) {
    throw new MockError(400, "El conteo físico debe incluir al menos un artículo");
  }

  const conteo = insertRow(db, "conteos_fisicos", {
    fecha_conteo: fecha,
    responsable: optionalString(payload.responsable),
    observaciones: optionalString(payload.observaciones),
    creado_en: when ?? isoNow(),
  });

  const detalles = rawDetalles.map((item) => {
    const articulo = getRow(db, "articulos", item.articulo_id, "Artículo");
    const contado = num(item.conteo_fisico);
    if (contado < 0) throw new MockError(400, "El conteo físico no puede ser negativo");
    const sistema = num(articulo.existencia_actual);
    return insertRow(db, "conteos_detalles", {
      conteo_id: conteo.id_conteo_fisico,
      articulo_id: articulo.id_articulo,
      existencia_sistema: qty(sistema),
      conteo_fisico: qty(contado),
      diferencia: qty(contado - sistema),
      ajuste_aplicado: false,
      motivo_diferencia: optionalString(item.motivo_diferencia),
    });
  });

  registrarBitacora(db, "conteos_fisicos", conteo.id_conteo_fisico, "INSERTAR", conteo, {
    ocurridoEn: when ?? isoNow(),
  });

  return { conteo, detalles };
}

function obtenerResumenExistencias(db: MockDatabase) {
  return table(db, "articulos")
    .filter((articulo) => articulo.activo)
    .map((articulo) => {
      const categoria = findRow(db, "categorias_articulo", articulo.categoria_articulo_id);
      const unidad = findRow(db, "unidades_medida", articulo.unidad_medida_id);
      const movimientos = table(db, "movimientos_inventario").filter(
        (mov) => mov.articulo_id === articulo.id_articulo,
      );

      let entradas = 0;
      let salidas = 0;
      for (const mov of movimientos) {
        const tipo = findRow(db, "tipos_movimiento", mov.tipo_movimiento_id);
        if (tipo?.codigo === "COMPRA") entradas += num(mov.cantidad_entrada);
        if (tipo?.codigo === "VENTA") salidas += num(mov.cantidad_salida);
      }

      const existencia = num(articulo.existencia_actual);
      return {
        id_articulo: articulo.id_articulo,
        codigo: articulo.codigo,
        articulo: articulo.nombre,
        categoria: categoria?.nombre ?? "—",
        unidad_medida: unidad?.nombre ?? "—",
        unidad_abrev: unidad?.abreviatura ?? "—",
        costo_unitario: money(articulo.costo_unitario),
        inventario_inicial: qty(articulo.inventario_inicial),
        entradas: qty(entradas),
        salidas: qty(salidas),
        existencia: qty(existencia),
        valor_total_dolares: money(existencia * num(articulo.costo_unitario)),
        stock_minimo: qty(articulo.stock_minimo),
        alerta_stock_bajo: existencia <= num(articulo.stock_minimo),
      };
    })
    .sort((a, b) => a.articulo.localeCompare(b.articulo, "es"));
}

/* --------------------------------- Semilla ---------------------------------- */

function seedDatabase(): MockDatabase {
  const db: MockDatabase = { seq: {}, tables: {} };
  const creado = isoOffset(-180, 9);

  const catalogSeed: Record<string, Row[]> = {
    tipos_proveedor: [
      { codigo: "LOCAL", nombre: "Local", descripcion: "Proveedor ubicado dentro del país/zona local" },
      { codigo: "NACIONAL", nombre: "Nacional", descripcion: "Proveedor a nivel nacional" },
      { codigo: "EXTRANJERO", nombre: "Extranjero", descripcion: "Proveedor de importación" },
    ],
    categorias_articulo: [
      { codigo: "ATAUD", nombre: "Ataúd", descripcion: "Ataúdes y cofres funerarios" },
      { codigo: "URNA", nombre: "Urna", descripcion: "Urnas para cenizas" },
      { codigo: "INSUMO", nombre: "Insumo", descripcion: "Consumibles (candelas, flores, preparación, etc.)" },
      {
        codigo: "EQUIPO_RETORNABLE",
        nombre: "Equipo Retornable",
        descripcion: "Equipo de velación y mobiliario reutilizable",
      },
      { codigo: "OTRO", nombre: "Otro", descripcion: "Otros artículos varios" },
    ],
    unidades_medida: [
      { codigo: "UNIDAD", nombre: "Unidad", abreviatura: "UND" },
      { codigo: "CAJA", nombre: "Caja", abreviatura: "CJA" },
      { codigo: "PAQUETE", nombre: "Paquete", abreviatura: "PAQ" },
      { codigo: "SERVICIO", nombre: "Servicio", abreviatura: "SRV" },
    ],
    tipos_documento: [
      { codigo: "CCF", nombre: "Comprobante de Crédito Fiscal", aplica_compras: true, aplica_ventas: true },
      { codigo: "FCF", nombre: "Factura Consumidor Final", aplica_compras: true, aplica_ventas: true },
      { codigo: "FSE", nombre: "Factura de Sujeto Excluido", aplica_compras: true, aplica_ventas: false },
      { codigo: "NOTA_ENVIO", nombre: "Nota de Envío", aplica_compras: true, aplica_ventas: true },
      { codigo: "OTRO", nombre: "Otro Documento", aplica_compras: true, aplica_ventas: true },
    ],
    estados_servicio: [
      { codigo: "ACTIVO", nombre: "Activo", orden_flujo: 1, es_final: false },
      { codigo: "COMPLETADO", nombre: "Completado", orden_flujo: 2, es_final: true },
      { codigo: "CANCELADO", nombre: "Cancelado", orden_flujo: 3, es_final: true },
    ],
    tipos_movimiento: [
      { codigo: "INVENTARIO_INICIAL", nombre: "Inventario Inicial", naturaleza: "ENTRADA", es_sistema: true },
      { codigo: "COMPRA", nombre: "Compra de Mercadería", naturaleza: "ENTRADA", es_sistema: true },
      { codigo: "VENTA", nombre: "Venta / Salida", naturaleza: "SALIDA", es_sistema: true },
      { codigo: "AJUSTE_CONTEO", nombre: "Ajuste por Conteo", naturaleza: "MIXTO", es_sistema: true },
      { codigo: "DEVOLUCION", nombre: "Devolución", naturaleza: "MIXTO", es_sistema: false },
    ],
    acciones_auditoria: [
      { codigo: "INSERTAR", nombre: "Insertar" },
      { codigo: "ACTUALIZAR", nombre: "Actualizar" },
      { codigo: "ELIMINAR", nombre: "Eliminar" },
      { codigo: "ANULAR", nombre: "Anular" },
    ],
  };

  for (const [name, rows] of Object.entries(catalogSeed)) {
    for (const row of rows) {
      insertRow(db, name, { ...row, activo: true, creado_en: creado });
    }
  }

  /* Proveedores */
  const proveedoresSeed = [
    {
      nrc: "06141234501012",
      nombre: "Distribuidora El Descanso, S.A. de C.V.",
      tipo: "NACIONAL",
      telefono: "+503 2222-4180",
      correo: "ventas@eldescanso.com.sv",
      direccion: "Calle Los Sisimiles, San Salvador",
    },
    {
      nrc: "06140112201015",
      nombre: "Maderas Santa Elena",
      tipo: "LOCAL",
      telefono: "+503 2441-9075",
      correo: "contacto@maderassantaelena.com",
      direccion: "Cantón El Matazano, Santa Ana",
    },
    {
      nrc: "06140987601011",
      nombre: "Flores y Arreglos Lourdes",
      tipo: "LOCAL",
      telefono: "+503 2288-3310",
      correo: "pedidos@arregloslourdes.com",
      direccion: "Mercado Central, Local 14, San Salvador",
    },
    {
      nrc: "06142200101019",
      nombre: "Importadora Fúnebre Centroamericana",
      tipo: "EXTRANJERO",
      telefono: "+502 2210-8842",
      correo: "exportaciones@ifca.com.gt",
      direccion: "Zona 9, Ciudad de Guatemala",
    },
  ];
  proveedoresSeed.forEach((proveedor, index) => {
    insertRow(db, "proveedores", {
      nrc: proveedor.nrc,
      nombre: proveedor.nombre,
      tipo_proveedor_id: getCatalogByCode(db, "tipos_proveedor", proveedor.tipo)?.id_tipo_proveedor ?? 1,
      telefono: proveedor.telefono,
      correo: proveedor.correo,
      direccion: proveedor.direccion,
      activo: true,
      creado_en: isoOffset(-95 + index * 6, 11),
      actualizado_en: isoOffset(-40 + index, 15),
    });
  });

  /* Artículos */
  const articulosSeed = [
    { codigo: "ATA-001", nombre: "Ataúd Roble Clásico", cat: "ATAUD", uni: "UNIDAD", costo: 420, precio: 780, inicial: 6, minimo: 2 },
    { codigo: "ATA-002", nombre: "Ataúd Caoba Imperial", cat: "ATAUD", uni: "UNIDAD", costo: 680, precio: 1250, inicial: 3, minimo: 2 },
    { codigo: "ATA-003", nombre: "Ataúd Metálico Bronce", cat: "ATAUD", uni: "UNIDAD", costo: 850, precio: 1500, inicial: 2, minimo: 2 },
    { codigo: "ATA-004", nombre: "Ataúd Económico de Pino", cat: "ATAUD", uni: "UNIDAD", costo: 210, precio: 420, inicial: 9, minimo: 4 },
    { codigo: "URN-001", nombre: "Urna de Mármol Blanco", cat: "URNA", uni: "UNIDAD", costo: 95, precio: 195, inicial: 8, minimo: 3 },
    { codigo: "URN-002", nombre: "Urna de Madera Nogal", cat: "URNA", uni: "UNIDAD", costo: 70, precio: 145, inicial: 12, minimo: 4 },
    { codigo: "URN-003", nombre: "Urna Biodegradable", cat: "URNA", uni: "UNIDAD", costo: 40, precio: 85, inicial: 3, minimo: 5 },
    { codigo: "INS-001", nombre: "Kit de Velación Premium", cat: "INSUMO", uni: "PAQUETE", costo: 35, precio: 75, inicial: 24, minimo: 10 },
    { codigo: "INS-002", nombre: "Cirios y Candelabros", cat: "INSUMO", uni: "CAJA", costo: 18, precio: 38, inicial: 15, minimo: 6 },
    { codigo: "INS-003", nombre: "Sábana de Traslado", cat: "INSUMO", uni: "UNIDAD", costo: 8, precio: 18, inicial: 40, minimo: 12 },
    { codigo: "EQP-001", nombre: "Coche Velatorio", cat: "EQUIPO_RETORNABLE", uni: "UNIDAD", costo: 900, precio: 150, inicial: 2, minimo: 1, retornable: true },
    { codigo: "EQP-002", nombre: "Carpa de Velación", cat: "EQUIPO_RETORNABLE", uni: "UNIDAD", costo: 350, precio: 80, inicial: 3, minimo: 1, retornable: true },
  ];
  articulosSeed.forEach((item, index) => {
    const articulo = insertRow(db, "articulos", {
      codigo: item.codigo,
      nombre: item.nombre,
      categoria_articulo_id: getCatalogByCode(db, "categorias_articulo", item.cat)?.id_categoria_articulo ?? 1,
      unidad_medida_id: getCatalogByCode(db, "unidades_medida", item.uni)?.id_unidad_medida ?? 1,
      costo_unitario: money(item.costo),
      precio_venta: money(item.precio),
      inventario_inicial: qty(item.inicial),
      existencia_actual: "0",
      stock_minimo: qty(item.minimo),
      es_retornable: Boolean(item.retornable),
      activo: true,
      creado_en: isoOffset(-90 + index, 10),
      actualizado_en: isoOffset(-90 + index, 10),
    });
    if (item.inicial > 0) {
      registrarMovimiento(db, {
        articulo_id: articulo.id_articulo,
        tipo_movimiento_id: tipoMovimientoId(db, "INVENTARIO_INICIAL"),
        fecha_movimiento: dateOffset(-90 + index),
        cantidad_entrada: item.inicial,
        cantidad_salida: 0,
        costo_unitario: item.costo,
        referencia_tabla: "inventario_inicial",
        notas: "Registro de inventario inicial",
        createdWhen: isoOffset(-90 + index, 10),
      });
    }
  });

  const articuloId = (codigo: string) => getCatalogByCode(db, "articulos", codigo)!.id_articulo;
  const unidadId = (codigo: string) => getCatalogByCode(db, "unidades_medida", codigo)!.id_unidad_medida;
  const docId = (codigo: string) => getCatalogByCode(db, "tipos_documento", codigo)!.id_tipo_documento;
  const proveedorId = (nrc: string) =>
    table(db, "proveedores").find((row) => row.nrc === nrc)!.id_proveedor;

  /* Compras */
  crearCompraCore(
    db,
    {
      tipo_documento_id: docId("CCF"),
      numero_documento: "CCF-1042",
      fecha_compra: dateOffset(-18),
      proveedor_id: proveedorId(proveedoresSeed[0].nrc),
      observaciones: "Reposición de ataúdes para temporada de fin de año",
      detalles: [
        { articulo_id: articuloId("ATA-001"), unidad_medida_id: unidadId("UNIDAD"), cantidad: 2, costo_unitario: 420 },
        { articulo_id: articuloId("ATA-004"), unidad_medida_id: unidadId("UNIDAD"), cantidad: 3, costo_unitario: 210 },
      ],
    },
    isoOffset(-18, 9, 30),
  );

  crearCompraCore(
    db,
    {
      tipo_documento_id: docId("FCF"),
      numero_documento: "FCF-2381",
      fecha_compra: dateOffset(-9),
      proveedor_id: proveedorId(proveedoresSeed[2].nrc),
      observaciones: "Insumos de velación y urnas",
      detalles: [
        { articulo_id: articuloId("INS-001"), unidad_medida_id: unidadId("PAQUETE"), cantidad: 10, costo_unitario: 35 },
        { articulo_id: articuloId("INS-003"), unidad_medida_id: unidadId("UNIDAD"), cantidad: 20, costo_unitario: 8 },
        { articulo_id: articuloId("URN-001"), unidad_medida_id: unidadId("UNIDAD"), cantidad: 4, costo_unitario: 95 },
      ],
    },
    isoOffset(-9, 14, 15),
  );

  /* Servicios funerarios */
  const anio = new Date().getFullYear();
  const estados = {
    activo: getCatalogByCode(db, "estados_servicio", "ACTIVO")!.id_estado_servicio,
    completado: getCatalogByCode(db, "estados_servicio", "COMPLETADO")!.id_estado_servicio,
    cancelado: getCatalogByCode(db, "estados_servicio", "CANCELADO")!.id_estado_servicio,
  };
  const serviciosSeed = [
    {
      codigo: `SF-${anio}-001`,
      fallecido: "María Elena Torres de Ramírez",
      responsable: "Jorge Alberto Torres",
      telefono: "+503 7712-4408",
      fallecimiento: -14,
      velacion: -13,
      lugar: "Capilla San José",
      destino: "Cementerio General",
      estado: estados.completado,
      observaciones: "Servicio completo con sala principal.",
    },
    {
      codigo: `SF-${anio}-002`,
      fallecido: "Roberto Antonio Menjívar",
      responsable: "Ana Lucía Menjívar",
      telefono: "+503 7610-3321",
      fallecimiento: -10,
      velacion: -10,
      lugar: "Capilla La Resurrección",
      destino: "Cremación · Jardín de la Paz",
      estado: estados.completado,
      observaciones: "Incluye urna de mármol.",
    },
    {
      codigo: `SF-${anio}-003`,
      fallecido: "Carmen Lucía Rivas de Sorto",
      responsable: "Marta Rivas",
      telefono: "+503 7890-1145",
      fallecimiento: -5,
      velacion: -4,
      lugar: "Capilla Santa Lucía",
      destino: "Cementerio Municipal",
      estado: estados.completado,
      observaciones: null,
    },
    {
      codigo: `SF-${anio}-004`,
      fallecido: "Juan Carlos Portillo Mejía",
      responsable: "Rosa Amelia Portillo",
      telefono: "+503 7445-9087",
      fallecimiento: -2,
      velacion: -2,
      lugar: "Salón Velatorio Principal",
      destino: "Cementerio La Bermeja",
      estado: estados.activo,
      observaciones: "Velación de dos días. Pendiente trámites de inhumación.",
    },
    {
      codigo: `SF-${anio}-005`,
      fallecido: "José Antonio Cruz Lemus",
      responsable: "Elena Cruz",
      telefono: "+503 7012-5533",
      fallecimiento: 0,
      velacion: 0,
      lugar: "Salón Velatorio Principal",
      destino: "Cremación · Jardín de la Paz",
      estado: estados.activo,
      observaciones: "Traslado desde Sonsonate programado para esta tarde.",
    },
    {
      codigo: `SF-${anio}-006`,
      fallecido: "Pedro Antonio Salazar",
      responsable: "Luis Salazar",
      telefono: "+503 2201-7788",
      fallecimiento: -8,
      velacion: -7,
      lugar: "Capilla El Carmen",
      destino: "Cementerio General",
      estado: estados.cancelado,
      observaciones: "Servicio anulado por decisión de la familia.",
    },
  ];
  serviciosSeed.forEach((servicio, index) => {
    insertRow(db, "servicios_funerarios", {
      codigo_servicio: servicio.codigo,
      nombre_fallecido: servicio.fallecido,
      nombre_responsable: servicio.responsable,
      telefono_contacto: servicio.telefono,
      fecha_fallecimiento: dateOffset(servicio.fallecimiento),
      fecha_velacion: dateOffset(servicio.velacion),
      lugar_velacion: servicio.lugar,
      destino_final: servicio.destino,
      estado_servicio_id: servicio.estado,
      observaciones: servicio.observaciones,
      creado_en: isoOffset(servicio.fallecimiento - 1, 8, 45),
    });
    if (index === 3) {
      // actualización de estado del servicio activo
      registrarBitacora(
        db,
        "servicios_funerarios",
        table(db, "servicios_funerarios").at(-1)!.id_servicio_funerario,
        "ACTUALIZAR",
        { estado_servicio_id: servicio.estado, observaciones: servicio.observaciones },
        { usuario: "Marta Jiménez", ocurridoEn: isoOffset(-1, 16, 20) },
      );
    }
  });

  const servicioId = (codigo: string) =>
    table(db, "servicios_funerarios").find((row) => row.codigo_servicio === codigo)!.id_servicio_funerario;

  /* Ventas */
  const ventasSeed = [
    {
      tipo: "FCF",
      numero: "FCF-5501",
      offset: -14,
      cliente: "Familia Hernández",
      servicio: `SF-${anio}-001`,
      lineas: [
        { art: "ATA-004", cant: 1, precio: 420 },
        { art: "INS-003", cant: 2, precio: 18 },
      ],
    },
    {
      tipo: "CCF",
      numero: "CCF-5502",
      offset: -10,
      cliente: "Familia Menjívar",
      servicio: `SF-${anio}-002`,
      lineas: [
        { art: "ATA-001", cant: 1, precio: 780 },
        { art: "INS-001", cant: 1, precio: 75 },
        { art: "INS-002", cant: 2, precio: 38 },
      ],
    },
    {
      tipo: "FCF",
      numero: "FCF-5503",
      offset: -5,
      cliente: "Familia Rivas",
      servicio: null,
      lineas: [
        { art: "URN-001", cant: 1, precio: 195 },
        { art: "INS-003", cant: 2, precio: 18 },
      ],
    },
    {
      tipo: "FCF",
      numero: "FCF-5504",
      offset: -2,
      cliente: "Familia Portillo",
      servicio: `SF-${anio}-004`,
      lineas: [
        { art: "ATA-002", cant: 1, precio: 1250 },
        { art: "INS-001", cant: 1, precio: 75 },
      ],
    },
    {
      tipo: "FCF",
      numero: "FCF-5505",
      offset: 0,
      cliente: "Familia Cruz",
      servicio: `SF-${anio}-005`,
      lineas: [
        { art: "URN-002", cant: 1, precio: 145 },
        { art: "INS-002", cant: 1, precio: 38 },
        { art: "INS-003", cant: 2, precio: 18 },
      ],
    },
  ];
  ventasSeed.forEach((venta, index) => {
    crearVentaCore(
      db,
      {
        tipo_documento_id: docId(venta.tipo),
        numero_documento: venta.numero,
        fecha_venta: dateOffset(venta.offset),
        cliente_nombre: venta.cliente,
        servicio_id: venta.servicio ? servicioId(venta.servicio) : null,
        observaciones: index === 0 ? "Incluye traslado local." : null,
        detalles: venta.lineas.map((linea) => ({
          articulo_id: articuloId(linea.art),
          unidad_medida_id: findRow(db, "articulos", articuloId(linea.art))!.unidad_medida_id,
          cantidad: linea.cant,
          precio_unitario: linea.precio,
        })),
      },
      isoOffset(venta.offset, 11 + index, 20),
    );
  });

  /* Paquetes */
  const paquetesSeed = [
    {
      codigo: "PAQ-VELACION",
      nombre: "Velación Integral",
      descripcion: "Ataúd de roble, kit de velación, cirios y sábanas para un servicio completo de tres días.",
      precio: 1450,
      detalles: [
        { art: "ATA-001", cant: 1 },
        { art: "INS-001", cant: 1 },
        { art: "INS-002", cant: 2 },
        { art: "INS-003", cant: 2 },
      ],
    },
    {
      codigo: "PAQ-CREMAGON",
      nombre: "Despedida y Cremación",
      descripcion: "Urna de mármol blanco y sábana de traslado para servicio de cremación.",
      precio: 980,
      detalles: [
        { art: "URN-001", cant: 1 },
        { art: "INS-003", cant: 1 },
      ],
    },
    {
      codigo: "PAQ-HUMILDE",
      nombre: "Despedida Humilde",
      descripcion: "Opción económica con ataúd de pino, sábanas y cirios.",
      precio: 620,
      detalles: [
        { art: "ATA-004", cant: 1 },
        { art: "INS-003", cant: 2 },
        { art: "INS-002", cant: 1 },
      ],
    },
  ];
  paquetesSeed.forEach((paquete, index) => {
    const row = insertRow(db, "paquetes", {
      codigo: paquete.codigo,
      nombre: paquete.nombre,
      descripcion: paquete.descripcion,
      precio_total: money(paquete.precio),
      activo: true,
      creado_en: isoOffset(-60 + index * 4, 12),
    });
    paquete.detalles.forEach((detalle) => {
      insertRow(db, "paquetes_detalles", {
        paquete_id: row.id_paquete,
        articulo_id: articuloId(detalle.art),
        cantidad: qty(detalle.cant),
      });
    });
  });

  /* Conteos físicos */
  // Conteo histórico ya aplicado (sin diferencias)
  const conteoAplicado = insertRow(db, "conteos_fisicos", {
    fecha_conteo: dateOffset(-3),
    responsable: "Carlos Mejía",
    observaciones: "Conteo general de cierre de mes",
    creado_en: isoOffset(-3, 17, 10),
  });
  [
    { art: "ATA-001", valor: 7 },
    { art: "INS-003", valor: 54 },
  ].forEach((item) => {
    insertRow(db, "conteos_detalles", {
      conteo_id: conteoAplicado.id_conteo_fisico,
      articulo_id: articuloId(item.art),
      existencia_sistema: qty(item.valor),
      conteo_fisico: qty(item.valor),
      diferencia: "0",
      ajuste_aplicado: true,
      motivo_diferencia: null,
    });
  });

  // Conteo abierto con diferencias
  crearConteoCore(
    db,
    {
      fecha_conteo: dateOffset(-1),
      responsable: "Marta Jiménez",
      observaciones: "Conteo cíclico de urnas biodegradables y cirios",
      detalles: [
        {
          articulo_id: articuloId("URN-003"),
          conteo_fisico: 2,
          motivo_diferencia: "Unidad dañada en bodega",
        },
        {
          articulo_id: articuloId("INS-002"),
          conteo_fisico: 13,
          motivo_diferencia: "Diferencia por préstamo interno no registrado",
        },
      ],
    },
    isoOffset(-1, 17, 45),
  );

  /* Bitácora adicional */
  registrarBitacora(
    db,
    "articulos",
    articuloId("ATA-002"),
    "ACTUALIZAR",
    { precio_venta: "1250.00" },
    {
      usuario: "Marta Jiménez",
      datosAnteriores: { precio_venta: "1190.00" },
      ocurridoEn: isoOffset(-11, 9, 12),
    },
  );
  registrarBitacora(
    db,
    "servicios_funerarios",
    servicioId(`SF-${anio}-006`),
    "ANULAR",
    { estado_servicio_id: estados.cancelado },
    {
      usuario: "Carlos Mejía",
      datosAnteriores: { estado_servicio_id: estados.activo },
      ocurridoEn: isoOffset(-6, 15, 40),
    },
  );
  registrarBitacora(
    db,
    "proveedores",
    proveedorId(proveedoresSeed[2].nrc),
    "ACTUALIZAR",
    { telefono: "+503 2288-3310", correo: "pedidos@arregloslourdes.com" },
    {
      usuario: "Marta Jiménez",
      datosAnteriores: { telefono: "+503 2288-3300" },
      ocurridoEn: isoOffset(-20, 11, 5),
    },
  );

  return db;
}

function getDb(): MockDatabase {
  const globalStore = globalThis as unknown as Record<string, MockDatabase | undefined>;
  if (!globalStore[GLOBAL_KEY]) {
    globalStore[GLOBAL_KEY] = seedDatabase();
  }
  return globalStore[GLOBAL_KEY] as MockDatabase;
}

/* ------------------------------- CRUD genérico ------------------------------ */

interface SimpleResourceConfig {
  table: string;
  label: string;
  fields: string[];
  required: string[];
  uniqueField?: string;
  softDelete?: boolean;
  touchUpdatedAt?: boolean;
  defaults?: () => Row;
  normalize?: (input: Row, isUpdate: boolean) => Row;
}

const SIMPLE_RESOURCES: Record<string, SimpleResourceConfig> = {
  tipos_proveedor: {
    table: "tipos_proveedor",
    label: "Tipo de proveedor",
    fields: ["codigo", "nombre", "descripcion", "activo"],
    required: ["codigo", "nombre"],
    uniqueField: "codigo",
    normalize: (input) => ({
      ...input,
      ...(input.codigo !== undefined ? { codigo: String(input.codigo).trim().toUpperCase() } : {}),
      ...(input.descripcion !== undefined ? { descripcion: optionalString(input.descripcion) } : {}),
      ...(input.activo !== undefined ? { activo: toBool(input.activo, true) } : {}),
    }),
  },
  categorias_articulo: {
    table: "categorias_articulo",
    label: "Categoría de artículo",
    fields: ["codigo", "nombre", "descripcion", "activo"],
    required: ["codigo", "nombre"],
    uniqueField: "codigo",
    normalize: (input) => ({
      ...input,
      ...(input.codigo !== undefined ? { codigo: String(input.codigo).trim().toUpperCase() } : {}),
      ...(input.descripcion !== undefined ? { descripcion: optionalString(input.descripcion) } : {}),
      ...(input.activo !== undefined ? { activo: toBool(input.activo, true) } : {}),
    }),
  },
  unidades_medida: {
    table: "unidades_medida",
    label: "Unidad de medida",
    fields: ["codigo", "nombre", "abreviatura", "activo"],
    required: ["codigo", "nombre", "abreviatura"],
    uniqueField: "codigo",
    normalize: (input) => ({
      ...input,
      ...(input.codigo !== undefined ? { codigo: String(input.codigo).trim().toUpperCase() } : {}),
      ...(input.abreviatura !== undefined
        ? { abreviatura: String(input.abreviatura).trim().toUpperCase() }
        : {}),
      ...(input.activo !== undefined ? { activo: toBool(input.activo, true) } : {}),
    }),
  },
  tipos_documento: {
    table: "tipos_documento",
    label: "Tipo de documento",
    fields: ["codigo", "nombre", "aplica_compras", "aplica_ventas", "activo"],
    required: ["codigo", "nombre"],
    uniqueField: "codigo",
    defaults: () => ({ aplica_compras: true, aplica_ventas: true }),
    normalize: (input) => ({
      ...input,
      ...(input.codigo !== undefined ? { codigo: String(input.codigo).trim().toUpperCase() } : {}),
      ...(input.aplica_compras !== undefined
        ? { aplica_compras: toBool(input.aplica_compras, true) }
        : {}),
      ...(input.aplica_ventas !== undefined ? { aplica_ventas: toBool(input.aplica_ventas, true) } : {}),
      ...(input.activo !== undefined ? { activo: toBool(input.activo, true) } : {}),
    }),
  },
  estados_servicio: {
    table: "estados_servicio",
    label: "Estado de servicio",
    fields: ["codigo", "nombre", "orden_flujo", "es_final", "activo"],
    required: ["codigo", "nombre"],
    uniqueField: "codigo",
    defaults: () => ({ orden_flujo: 1, es_final: false }),
    normalize: (input) => ({
      ...input,
      ...(input.codigo !== undefined ? { codigo: String(input.codigo).trim().toUpperCase() } : {}),
      ...(input.orden_flujo !== undefined ? { orden_flujo: Math.trunc(num(input.orden_flujo)) } : {}),
      ...(input.es_final !== undefined ? { es_final: toBool(input.es_final) } : {}),
      ...(input.activo !== undefined ? { activo: toBool(input.activo, true) } : {}),
    }),
  },
  tipos_movimiento: {
    table: "tipos_movimiento",
    label: "Tipo de movimiento",
    fields: ["codigo", "nombre", "naturaleza", "es_sistema", "activo"],
    required: ["codigo", "nombre", "naturaleza"],
    uniqueField: "codigo",
    defaults: () => ({ es_sistema: false }),
    normalize: (input) => {
      if (input.naturaleza !== undefined) {
        const naturaleza = String(input.naturaleza).trim().toUpperCase();
        if (!["ENTRADA", "SALIDA", "MIXTO"].includes(naturaleza)) {
          throw new MockError(400, "La naturaleza debe ser ENTRADA, SALIDA o MIXTO");
        }
        input.naturaleza = naturaleza;
      }
      return {
        ...input,
        ...(input.codigo !== undefined ? { codigo: String(input.codigo).trim().toUpperCase() } : {}),
        ...(input.es_sistema !== undefined ? { es_sistema: toBool(input.es_sistema) } : {}),
        ...(input.activo !== undefined ? { activo: toBool(input.activo, true) } : {}),
      };
    },
  },
  acciones_auditoria: {
    table: "acciones_auditoria",
    label: "Acción de auditoría",
    fields: ["codigo", "nombre", "activo"],
    required: ["codigo", "nombre"],
    uniqueField: "codigo",
    normalize: (input) => ({
      ...input,
      ...(input.codigo !== undefined ? { codigo: String(input.codigo).trim().toUpperCase() } : {}),
      ...(input.activo !== undefined ? { activo: toBool(input.activo, true) } : {}),
    }),
  },
  proveedores: {
    table: "proveedores",
    label: "Proveedor",
    fields: ["nrc", "nombre", "tipo_proveedor_id", "telefono", "correo", "direccion", "activo"],
    required: ["nrc", "nombre", "tipo_proveedor_id"],
    uniqueField: "nrc",
    touchUpdatedAt: true,
    normalize: (input) => ({
      ...input,
      ...(input.nrc !== undefined ? { nrc: String(input.nrc).trim() } : {}),
      ...(input.tipo_proveedor_id !== undefined
        ? { tipo_proveedor_id: requireId(input.tipo_proveedor_id, "El tipo de proveedor") }
        : {}),
      ...(input.telefono !== undefined ? { telefono: optionalString(input.telefono) } : {}),
      ...(input.correo !== undefined ? { correo: optionalString(input.correo) } : {}),
      ...(input.direccion !== undefined ? { direccion: optionalString(input.direccion) } : {}),
      ...(input.activo !== undefined ? { activo: toBool(input.activo, true) } : {}),
    }),
  },
};

const REFERENCES: Record<string, { table: string; field: string; label: string }[]> = {
  tipos_proveedor: [{ table: "proveedores", field: "tipo_proveedor_id", label: "proveedores" }],
  categorias_articulo: [{ table: "articulos", field: "categoria_articulo_id", label: "artículos" }],
  unidades_medida: [
    { table: "articulos", field: "unidad_medida_id", label: "artículos" },
    { table: "ventas_detalles", field: "unidad_medida_id", label: "detalles de venta" },
    { table: "compras_detalles", field: "unidad_medida_id", label: "detalles de compra" },
  ],
  tipos_documento: [
    { table: "compras", field: "tipo_documento_id", label: "compras" },
    { table: "ventas", field: "tipo_documento_id", label: "ventas" },
  ],
  estados_servicio: [
    { table: "servicios_funerarios", field: "estado_servicio_id", label: "servicios funerarios" },
  ],
  tipos_movimiento: [
    { table: "movimientos_inventario", field: "tipo_movimiento_id", label: "movimientos" },
  ],
  acciones_auditoria: [
    { table: "bitacora_auditoria", field: "accion_auditoria_id", label: "bitácora" },
  ],
  proveedores: [{ table: "compras", field: "proveedor_id", label: "compras" }],
};

/* --------------------------------- Router ----------------------------------- */

function jsonOk(body: unknown, status = 200): MockResult {
  return { status, body };
}

function handleCatalogOrProvider(
  db: MockDatabase,
  resource: string,
  cfg: SimpleResourceConfig,
  method: string,
  rest: string[],
  body: Row,
): MockResult {
  const idKey = idField(cfg.table);
  const rows = table(db, cfg.table);

  if (rest.length === 0) {
    if (method === "GET") {
      return jsonOk([...rows].sort((a, b) => b[idKey] - a[idKey]));
    }
    if (method === "POST") {
      const payload: Row = {};
      for (const field of cfg.fields) {
        if (body[field] !== undefined) payload[field] = body[field];
      }
      for (const field of cfg.required) {
        if (payload[field] === undefined || payload[field] === null || payload[field] === "") {
          throw new MockError(400, `El campo "${field}" es obligatorio`);
        }
      }
      const normalized = {
        ...(cfg.defaults?.() ?? {}),
        ...(cfg.normalize ? cfg.normalize(payload, false) : payload),
      };
      if (normalized.activo === undefined) normalized.activo = true;

      const uniqueField = cfg.uniqueField;
      if (uniqueField && normalized[uniqueField]) {
        const duplicate = rows.find((row) => row[uniqueField] === normalized[uniqueField]);
        if (duplicate) {
          throw new MockError(
            409,
            `Ya existe un registro con ${uniqueField} "${normalized[uniqueField]}"`,
          );
        }
      }

      if (resource === "proveedores") {
        getRow(db, "tipos_proveedor", normalized.tipo_proveedor_id, "Tipo de proveedor");
      }

      const now = isoNow();
      const row = insertRow(db, cfg.table, {
        ...normalized,
        creado_en: now,
        ...(cfg.touchUpdatedAt ? { actualizado_en: now } : {}),
      });
      return jsonOk(row, 201);
    }
    throw new MockError(405, "Método no permitido");
  }

  if (rest.length === 2 && rest[1] === "desactivar") {
    if (method !== "PATCH") throw new MockError(405, "Método no permitido");
    if (cfg.softDelete === false) {
      throw new MockError(400, "Este recurso no admite desactivación");
    }
    const row = getRow(db, cfg.table, parseIdSegment(rest[0], cfg.label), cfg.label);
    row.activo = false;
    if (cfg.touchUpdatedAt) row.actualizado_en = isoNow();
    return jsonOk(row);
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");

  const id = parseIdSegment(rest[0], cfg.label);

  if (method === "GET") {
    return jsonOk(getRow(db, cfg.table, id, cfg.label));
  }

  if (method === "PATCH") {
    const row = getRow(db, cfg.table, id, cfg.label);
    const payload: Row = {};
    for (const field of cfg.fields) {
      if (body[field] !== undefined) payload[field] = body[field];
    }
    if (Object.keys(payload).length === 0) {
      throw new MockError(400, "No se recibieron campos para actualizar");
    }
    const normalized = cfg.normalize ? cfg.normalize(payload, true) : payload;
    const uniqueField = cfg.uniqueField;
    if (uniqueField && normalized[uniqueField] !== undefined) {
      const duplicate = rows.find(
        (candidate) => candidate[idKey] !== id && candidate[uniqueField] === normalized[uniqueField],
      );
      if (duplicate) {
        throw new MockError(
          409,
          `Ya existe un registro con ${uniqueField} "${normalized[uniqueField]}"`,
        );
      }
    }
    if (resource === "proveedores" && normalized.tipo_proveedor_id !== undefined) {
      getRow(db, "tipos_proveedor", normalized.tipo_proveedor_id, "Tipo de proveedor");
    }
    Object.assign(row, normalized);
    if (cfg.touchUpdatedAt) row.actualizado_en = isoNow();
    return jsonOk(row);
  }

  if (method === "DELETE") {
    const row = getRow(db, cfg.table, id, cfg.label);
    const refs = REFERENCES[resource] ?? [];
    for (const ref of refs) {
      const inUse = table(db, ref.table).some((candidate) => candidate[ref.field] === id);
      if (inUse) {
        throw new MockError(
          409,
          `No se puede eliminar el registro porque está asociado a ${ref.label}. Puedes desactivarlo.`,
        );
      }
    }
    db.tables[cfg.table] = rows.filter((candidate) => candidate[idKey] !== id);
    return { status: 204 };
  }

  throw new MockError(405, "Método no permitido");
}

function handleArticulos(
  db: MockDatabase,
  method: string,
  rest: string[],
  body: Row,
): MockResult {
  const idKey = "id_articulo";
  const rows = table(db, "articulos");

  if (rest.length === 1 && rest[0] === "resumen-existencias") {
    if (method !== "GET") throw new MockError(405, "Método no permitido");
    return jsonOk(obtenerResumenExistencias(db));
  }
  if (rest.length === 1 && rest[0] === "alertas-stock-bajo") {
    if (method !== "GET") throw new MockError(405, "Método no permitido");
    return jsonOk(obtenerResumenExistencias(db).filter((item) => item.alerta_stock_bajo));
  }

  const normalizeArticulo = (input: Row) => {
    const values: Row = {};
    if (input.codigo !== undefined) values.codigo = requireString(input.codigo, "El código", 30).toUpperCase();
    if (input.nombre !== undefined) values.nombre = requireString(input.nombre, "El nombre", 180);
    if (input.categoria_articulo_id !== undefined) {
      values.categoria_articulo_id = requireId(input.categoria_articulo_id, "La categoría");
      getRow(db, "categorias_articulo", values.categoria_articulo_id, "Categoría de artículo");
    }
    if (input.unidad_medida_id !== undefined) {
      values.unidad_medida_id = requireId(input.unidad_medida_id, "La unidad de medida");
      getRow(db, "unidades_medida", values.unidad_medida_id, "Unidad de medida");
    }
    if (input.costo_unitario !== undefined) {
      const costo = num(input.costo_unitario);
      if (costo < 0) throw new MockError(400, "El costo unitario no puede ser negativo");
      values.costo_unitario = money(costo);
    }
    if (input.precio_venta !== undefined) {
      const precio = num(input.precio_venta);
      if (precio < 0) throw new MockError(400, "El precio de venta no puede ser negativo");
      values.precio_venta = money(precio);
    }
    if (input.stock_minimo !== undefined) {
      const minimo = num(input.stock_minimo);
      if (minimo < 0) throw new MockError(400, "El stock mínimo no puede ser negativo");
      values.stock_minimo = qty(minimo);
    }
    if (input.inventario_inicial !== undefined) {
      const inicial = num(input.inventario_inicial);
      if (inicial < 0) throw new MockError(400, "El inventario inicial no puede ser negativo");
      values.inventario_inicial = qty(inicial);
    }
    if (input.es_retornable !== undefined) values.es_retornable = toBool(input.es_retornable);
    if (input.activo !== undefined) values.activo = toBool(input.activo, true);
    return values;
  };

  if (rest.length === 0) {
    if (method === "GET") return jsonOk([...rows].sort((a, b) => b[idKey] - a[idKey]));
    if (method === "POST") {
      const values = normalizeArticulo({
        codigo: "",
        nombre: "",
        costo_unitario: 0,
        precio_venta: 0,
        inventario_inicial: 0,
        stock_minimo: 0,
        ...body,
      });
      for (const required of ["codigo", "nombre"]) {
        if (!values[required]) throw new MockError(400, `El campo "${required}" es obligatorio`);
      }
      if (!values.categoria_articulo_id) throw new MockError(400, "La categoría es obligatoria");
      if (!values.unidad_medida_id) throw new MockError(400, "La unidad de medida es obligatoria");
      if (body.codigo === undefined) throw new MockError(400, "El código es obligatorio");
      if (body.categoria_articulo_id === undefined) {
        throw new MockError(400, "La categoría es obligatoria");
      }
      if (body.unidad_medida_id === undefined) {
        throw new MockError(400, "La unidad de medida es obligatoria");
      }
      const duplicate = rows.find((row) => row.codigo === values.codigo);
      if (duplicate) throw new MockError(409, `Ya existe un artículo con código "${values.codigo}"`);

      const now = isoNow();
      const inicial = num(values.inventario_inicial);
      const row = insertRow(db, "articulos", {
        codigo: values.codigo,
        nombre: values.nombre,
        categoria_articulo_id: values.categoria_articulo_id,
        unidad_medida_id: values.unidad_medida_id,
        costo_unitario: values.costo_unitario ?? "0.00",
        precio_venta: values.precio_venta ?? "0.00",
        inventario_inicial: values.inventario_inicial ?? "0",
        existencia_actual: "0",
        stock_minimo: values.stock_minimo ?? "0",
        es_retornable: values.es_retornable ?? false,
        activo: values.activo ?? true,
        creado_en: now,
        actualizado_en: now,
      });
      if (inicial > 0) {
        registrarMovimiento(db, {
          articulo_id: row.id_articulo,
          tipo_movimiento_id: tipoMovimientoId(db, "INVENTARIO_INICIAL"),
          fecha_movimiento: today(),
          cantidad_entrada: inicial,
          cantidad_salida: 0,
          costo_unitario: num(row.costo_unitario),
          referencia_tabla: "inventario_inicial",
          notas: "Inventario inicial del artículo",
        });
      }
      registrarBitacora(db, "articulos", row.id_articulo, "INSERTAR", row);
      return jsonOk(findRow(db, "articulos", row.id_articulo), 201);
    }
    throw new MockError(405, "Método no permitido");
  }

  if (rest.length === 2 && rest[1] === "desactivar") {
    if (method !== "PATCH") throw new MockError(405, "Método no permitido");
    const row = getRow(db, "articulos", parseIdSegment(rest[0], "Artículo"), "Artículo");
    row.activo = false;
    row.actualizado_en = isoNow();
    return jsonOk(row);
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");
  const id = parseIdSegment(rest[0], "Artículo");

  if (method === "GET") return jsonOk(getRow(db, "articulos", id, "Artículo"));

  if (method === "PATCH") {
    const row = getRow(db, "articulos", id, "Artículo");
    const values = normalizeArticulo(body);
    delete values.inventario_inicial;
    if (values.codigo) {
      const duplicate = rows.find((candidate) => candidate[idKey] !== id && candidate.codigo === values.codigo);
      if (duplicate) throw new MockError(409, `Ya existe un artículo con código "${values.codigo}"`);
    }
    Object.assign(row, values, { actualizado_en: isoNow() });
    registrarBitacora(db, "articulos", id, "ACTUALIZAR", row);
    return jsonOk(row);
  }

  if (method === "DELETE") {
    const row = getRow(db, "articulos", id, "Artículo");
    const enUso =
      table(db, "ventas_detalles").some((detalle) => detalle.articulo_id === id) ||
      table(db, "compras_detalles").some((detalle) => detalle.articulo_id === id) ||
      table(db, "movimientos_inventario").some((mov) => mov.articulo_id === id);
    if (enUso) {
      throw new MockError(
        409,
        `No se puede eliminar "${row.nombre}" porque tiene movimientos o documentos asociados. Puedes desactivarlo.`,
      );
    }
    db.tables.articulos = rows.filter((candidate) => candidate[idKey] !== id);
    return { status: 204 };
  }

  throw new MockError(405, "Método no permitido");
}

function handlePaquetes(db: MockDatabase, method: string, rest: string[], body: Row): MockResult {
  const rows = table(db, "paquetes");
  const detalles = table(db, "paquetes_detalles");

  const getPaqueteConDetalles = (id: number) => {
    const paquete = getRow(db, "paquetes", id, "Paquete");
    return { paquete, detalles: detalles.filter((detalle) => detalle.paquete_id === id) };
  };

  if (rest.length === 0) {
    if (method === "GET") return jsonOk([...rows].sort((a, b) => b.id_paquete - a.id_paquete));
    if (method === "POST") {
      const codigo = requireString(body.codigo, "El código", 30).toUpperCase();
      const nombre = requireString(body.nombre, "El nombre", 120);
      const precio = num(body.precio_total);
      if (precio < 0) throw new MockError(400, "El precio total no puede ser negativo");
      if (rows.some((row) => row.codigo === codigo)) {
        throw new MockError(409, `Ya existe un paquete con código "${codigo}"`);
      }
      const paquete = insertRow(db, "paquetes", {
        codigo,
        nombre,
        descripcion: optionalString(body.descripcion),
        precio_total: money(precio),
        activo: body.activo === undefined ? true : toBool(body.activo, true),
        creado_en: isoNow(),
      });
      const rawDetalles: Row[] = Array.isArray(body.detalles) ? body.detalles : [];
      for (const item of rawDetalles) {
        const articulo = getRow(db, "articulos", item.articulo_id, "Artículo");
        const cantidad = num(item.cantidad);
        if (cantidad <= 0) throw new MockError(400, "La cantidad de cada detalle debe ser mayor a cero");
        insertRow(db, "paquetes_detalles", {
          paquete_id: paquete.id_paquete,
          articulo_id: articulo.id_articulo,
          cantidad: qty(cantidad),
        });
      }
      registrarBitacora(db, "paquetes", paquete.id_paquete, "INSERTAR", paquete);
      return jsonOk(getPaqueteConDetalles(paquete.id_paquete), 201);
    }
    throw new MockError(405, "Método no permitido");
  }

  const id = parseIdSegment(rest[0], "Paquete");

  if (rest.length === 2 && rest[1] === "desactivar" && method === "PATCH") {
    const paquete = getRow(db, "paquetes", id, "Paquete");
    paquete.activo = false;
    return jsonOk(paquete);
  }

  if (rest.length === 2 && rest[1] === "detalles") {
    if (method !== "POST") throw new MockError(405, "Método no permitido");
    getRow(db, "paquetes", id, "Paquete");
    const articulo = getRow(db, "articulos", body.articulo_id, "Artículo");
    const cantidad = num(body.cantidad);
    if (cantidad <= 0) throw new MockError(400, "La cantidad debe ser mayor a cero");
    const detalle = insertRow(db, "paquetes_detalles", {
      paquete_id: id,
      articulo_id: articulo.id_articulo,
      cantidad: qty(cantidad),
    });
    return jsonOk(detalle, 201);
  }

  if (rest.length === 3 && rest[1] === "detalles" && method === "DELETE") {
    getRow(db, "paquetes", id, "Paquete");
    const detalleId = parseIdSegment(rest[2], "Detalle de paquete");
    const detalle = getRow(db, "paquetes_detalles", detalleId, "Detalle de paquete");
    if (detalle.paquete_id !== id) throw new MockError(404, "El detalle no pertenece al paquete");
    db.tables.paquetes_detalles = detalles.filter(
      (candidate) => candidate.id_detalle_paquete !== detalleId,
    );
    return { status: 204 };
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");

  if (method === "GET") return jsonOk(getPaqueteConDetalles(id));

  if (method === "PATCH") {
    const paquete = getRow(db, "paquetes", id, "Paquete");
    if (body.codigo !== undefined) {
      const codigo = requireString(body.codigo, "El código", 30).toUpperCase();
      if (rows.some((row) => row.id_paquete !== id && row.codigo === codigo)) {
        throw new MockError(409, `Ya existe un paquete con código "${codigo}"`);
      }
      paquete.codigo = codigo;
    }
    if (body.nombre !== undefined) paquete.nombre = requireString(body.nombre, "El nombre", 120);
    if (body.descripcion !== undefined) paquete.descripcion = optionalString(body.descripcion);
    if (body.precio_total !== undefined) {
      const precio = num(body.precio_total);
      if (precio < 0) throw new MockError(400, "El precio total no puede ser negativo");
      paquete.precio_total = money(precio);
    }
    if (body.activo !== undefined) paquete.activo = toBool(body.activo, true);
    registrarBitacora(db, "paquetes", id, "ACTUALIZAR", paquete);
    return jsonOk(paquete);
  }

  if (method === "DELETE") {
    getRow(db, "paquetes", id, "Paquete");
    db.tables.paquetes = rows.filter((row) => row.id_paquete !== id);
    db.tables.paquetes_detalles = detalles.filter((row) => row.paquete_id !== id);
    return { status: 204 };
  }

  throw new MockError(405, "Método no permitido");
}

function handleCompras(db: MockDatabase, method: string, rest: string[], body: Row): MockResult {
  const rows = table(db, "compras");
  const detalles = table(db, "compras_detalles");

  if (rest.length === 0) {
    if (method === "GET") return jsonOk([...rows].sort((a, b) => b.id_compra - a.id_compra));
    if (method === "POST") return jsonOk(crearCompraCore(db, body), 201);
    throw new MockError(405, "Método no permitido");
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");
  const id = parseIdSegment(rest[0], "Compra");

  if (method === "GET") {
    const compra = getRow(db, "compras", id, "Compra");
    return jsonOk({ compra, detalles: detalles.filter((detalle) => detalle.compra_id === id) });
  }

  if (method === "PATCH") {
    const compra = getRow(db, "compras", id, "Compra");
    if (body.tipo_documento_id !== undefined) {
      getRow(db, "tipos_documento", body.tipo_documento_id, "Tipo de documento");
      compra.tipo_documento_id = num(body.tipo_documento_id);
    }
    if (body.numero_documento !== undefined) {
      compra.numero_documento = requireString(body.numero_documento, "El número de documento", 60);
    }
    if (body.fecha_compra !== undefined) {
      compra.fecha_compra = validateDate(body.fecha_compra, "La fecha de compra");
    }
    if (body.proveedor_id !== undefined) {
      getRow(db, "proveedores", body.proveedor_id, "Proveedor");
      compra.proveedor_id = num(body.proveedor_id);
    }
    if (body.observaciones !== undefined) compra.observaciones = optionalString(body.observaciones);
    if (body.total_compra !== undefined) compra.total_compra = money(body.total_compra);
    registrarBitacora(db, "compras", id, "ACTUALIZAR", compra);
    return jsonOk(compra);
  }

  if (method === "DELETE") {
    getRow(db, "compras", id, "Compra");
    db.tables.compras = rows.filter((row) => row.id_compra !== id);
    db.tables.compras_detalles = detalles.filter((row) => row.compra_id !== id);
    registrarBitacora(db, "compras", id, "ELIMINAR", { id_compra: id });
    return { status: 204 };
  }

  throw new MockError(405, "Método no permitido");
}

function handleVentas(db: MockDatabase, method: string, rest: string[], body: Row): MockResult {
  const rows = table(db, "ventas");
  const detalles = table(db, "ventas_detalles");

  if (rest.length === 0) {
    if (method === "GET") return jsonOk([...rows].sort((a, b) => b.id_venta - a.id_venta));
    if (method === "POST") return jsonOk(crearVentaCore(db, body), 201);
    throw new MockError(405, "Método no permitido");
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");
  const id = parseIdSegment(rest[0], "Venta");

  if (method === "GET") {
    const venta = getRow(db, "ventas", id, "Venta");
    return jsonOk({ venta, detalles: detalles.filter((detalle) => detalle.venta_id === id) });
  }

  if (method === "PATCH") {
    const venta = getRow(db, "ventas", id, "Venta");
    if (body.tipo_documento_id !== undefined) {
      getRow(db, "tipos_documento", body.tipo_documento_id, "Tipo de documento");
      venta.tipo_documento_id = num(body.tipo_documento_id);
    }
    if (body.numero_documento !== undefined) {
      venta.numero_documento = requireString(body.numero_documento, "El número de documento", 60);
    }
    if (body.fecha_venta !== undefined) {
      venta.fecha_venta = validateDate(body.fecha_venta, "La fecha de venta");
    }
    if (body.cliente_nombre !== undefined) venta.cliente_nombre = optionalString(body.cliente_nombre);
    if (body.servicio_id !== undefined) {
      const servicioId = optionalId(body.servicio_id);
      if (servicioId) getRow(db, "servicios_funerarios", servicioId, "Servicio funerario");
      venta.servicio_id = servicioId;
    }
    if (body.observaciones !== undefined) venta.observaciones = optionalString(body.observaciones);
    if (body.total_venta !== undefined) venta.total_venta = money(body.total_venta);
    registrarBitacora(db, "ventas", id, "ACTUALIZAR", venta);
    return jsonOk(venta);
  }

  if (method === "DELETE") {
    getRow(db, "ventas", id, "Venta");
    db.tables.ventas = rows.filter((row) => row.id_venta !== id);
    db.tables.ventas_detalles = detalles.filter((row) => row.venta_id !== id);
    registrarBitacora(db, "ventas", id, "ELIMINAR", { id_venta: id });
    return { status: 204 };
  }

  throw new MockError(405, "Método no permitido");
}

function handleServicios(db: MockDatabase, method: string, rest: string[], body: Row): MockResult {
  const rows = table(db, "servicios_funerarios");
  const normalize = (input: Row, isUpdate: boolean) => {
    const values: Row = {};
    if (input.codigo_servicio !== undefined || !isUpdate) {
      values.codigo_servicio = requireString(input.codigo_servicio, "El código de servicio", 40).toUpperCase();
    }
    if (input.nombre_fallecido !== undefined || !isUpdate) {
      values.nombre_fallecido = requireString(input.nombre_fallecido, "El nombre del fallecido", 180);
    }
    if (input.nombre_responsable !== undefined || !isUpdate) {
      values.nombre_responsable = requireString(input.nombre_responsable, "El nombre del responsable", 180);
    }
    if (input.telefono_contacto !== undefined) values.telefono_contacto = optionalString(input.telefono_contacto);
    if (input.fecha_fallecimiento !== undefined) {
      values.fecha_fallecimiento = input.fecha_fallecimiento
        ? validateDate(input.fecha_fallecimiento, "La fecha de fallecimiento", true)
        : null;
    }
    if (input.fecha_velacion !== undefined) {
      values.fecha_velacion = input.fecha_velacion
        ? validateDate(input.fecha_velacion, "La fecha de velación", true)
        : null;
    }
    if (input.lugar_velacion !== undefined) values.lugar_velacion = optionalString(input.lugar_velacion);
    if (input.destino_final !== undefined) values.destino_final = optionalString(input.destino_final);
    if (input.estado_servicio_id !== undefined || !isUpdate) {
      const estadoId = requireId(input.estado_servicio_id, "El estado del servicio");
      getRow(db, "estados_servicio", estadoId, "Estado de servicio");
      values.estado_servicio_id = estadoId;
    }
    if (input.observaciones !== undefined) values.observaciones = optionalString(input.observaciones);
    return values;
  };

  if (rest.length === 0) {
    if (method === "GET") {
      return jsonOk([...rows].sort((a, b) => b.id_servicio_funerario - a.id_servicio_funerario));
    }
    if (method === "POST") {
      const values = normalize(body, false);
      if (rows.some((row) => row.codigo_servicio === values.codigo_servicio)) {
        throw new MockError(409, `Ya existe un servicio con código "${values.codigo_servicio}"`);
      }
      const row = insertRow(db, "servicios_funerarios", {
        telefono_contacto: null,
        fecha_fallecimiento: null,
        fecha_velacion: null,
        lugar_velacion: null,
        destino_final: null,
        observaciones: null,
        ...values,
        creado_en: isoNow(),
      });
      registrarBitacora(db, "servicios_funerarios", row.id_servicio_funerario, "INSERTAR", row);
      return jsonOk(row, 201);
    }
    throw new MockError(405, "Método no permitido");
  }

  const id = parseIdSegment(rest[0], "Servicio funerario");

  if (rest.length === 2 && rest[1] === "estado") {
    if (method !== "PATCH") throw new MockError(405, "Método no permitido");
    const row = getRow(db, "servicios_funerarios", id, "Servicio funerario");
    const estadoId = requireId(body.estado_servicio_id, "El estado del servicio");
    getRow(db, "estados_servicio", estadoId, "Estado de servicio");
    const anterior = { estado_servicio_id: row.estado_servicio_id, observaciones: row.observaciones };
    row.estado_servicio_id = estadoId;
    if (body.observaciones !== undefined && body.observaciones !== null) {
      row.observaciones = optionalString(body.observaciones);
    }
    registrarBitacora(db, "servicios_funerarios", id, "ACTUALIZAR", row, {
      datosAnteriores: anterior,
    });
    return jsonOk(row);
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");

  if (method === "GET") return jsonOk(getRow(db, "servicios_funerarios", id, "Servicio funerario"));

  if (method === "PATCH") {
    const row = getRow(db, "servicios_funerarios", id, "Servicio funerario");
    const values = normalize(body, true);
    if (values.codigo_servicio) {
      if (rows.some((candidate) => candidate.id_servicio_funerario !== id && candidate.codigo_servicio === values.codigo_servicio)) {
        throw new MockError(409, `Ya existe un servicio con código "${values.codigo_servicio}"`);
      }
    }
    Object.assign(row, values);
    registrarBitacora(db, "servicios_funerarios", id, "ACTUALIZAR", row);
    return jsonOk(row);
  }

  if (method === "DELETE") {
    const row = getRow(db, "servicios_funerarios", id, "Servicio funerario");
    if (table(db, "ventas").some((venta) => venta.servicio_id === id)) {
      throw new MockError(
        409,
        `No se puede eliminar el servicio "${row.codigo_servicio}" porque tiene ventas asociadas`,
      );
    }
    db.tables.servicios_funerarios = rows.filter(
      (candidate) => candidate.id_servicio_funerario !== id,
    );
    registrarBitacora(db, "servicios_funerarios", id, "ELIMINAR", { id_servicio_funerario: id });
    return { status: 204 };
  }

  throw new MockError(405, "Método no permitido");
}

function handleConteos(db: MockDatabase, method: string, rest: string[], body: Row): MockResult {
  const rows = table(db, "conteos_fisicos");
  const detalles = table(db, "conteos_detalles");

  const getConDetalles = (id: number) => {
    const conteo = getRow(db, "conteos_fisicos", id, "Conteo físico");
    return { conteo, detalles: detalles.filter((detalle) => detalle.conteo_id === id) };
  };

  if (rest.length === 0) {
    if (method === "GET") {
      return jsonOk([...rows].sort((a, b) => b.id_conteo_fisico - a.id_conteo_fisico));
    }
    if (method === "POST") return jsonOk(crearConteoCore(db, body), 201);
    throw new MockError(405, "Método no permitido");
  }

  const id = parseIdSegment(rest[0], "Conteo físico");

  if (rest.length === 2 && rest[1] === "aplicar-ajustes") {
    if (method !== "POST") throw new MockError(405, "Método no permitido");
    getRow(db, "conteos_fisicos", id, "Conteo físico");
    const lineas = detalles.filter((detalle) => detalle.conteo_id === id);
    if (lineas.length === 0) throw new MockError(400, "El conteo no tiene detalles");
    if (lineas.every((detalle) => detalle.ajuste_aplicado)) {
      throw new MockError(400, "Los ajustes de este conteo ya fueron aplicados");
    }
    for (const detalle of lineas) {
      if (detalle.ajuste_aplicado) continue;
      const articulo = getRow(db, "articulos", detalle.articulo_id, "Artículo");
      const sistema = num(detalle.existencia_sistema);
      const contado = num(detalle.conteo_fisico);
      const diferencia = round2(contado - sistema);
      if (diferencia !== 0) {
        registrarMovimiento(db, {
          articulo_id: detalle.articulo_id,
          tipo_movimiento_id: tipoMovimientoId(db, "AJUSTE_CONTEO"),
          fecha_movimiento: today(),
          cantidad_entrada: diferencia > 0 ? diferencia : 0,
          cantidad_salida: diferencia < 0 ? Math.abs(diferencia) : 0,
          costo_unitario: num(articulo.costo_unitario),
          referencia_tabla: "conteos_fisicos",
          referencia_id: id,
          notas: `Ajuste por conteo físico #${id}${detalle.motivo_diferencia ? `: ${detalle.motivo_diferencia}` : ""}`,
        });
      }
      detalle.ajuste_aplicado = true;
    }
    registrarBitacora(db, "conteos_fisicos", id, "ACTUALIZAR", {
      ...getConDetalles(id).conteo,
      ajustes_aplicados: true,
    });
    return jsonOk(getConDetalles(id));
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");

  if (method === "GET") return jsonOk(getConDetalles(id));

  if (method === "DELETE") {
    getRow(db, "conteos_fisicos", id, "Conteo físico");
    db.tables.conteos_fisicos = rows.filter((row) => row.id_conteo_fisico !== id);
    db.tables.conteos_detalles = detalles.filter((row) => row.conteo_id !== id);
    registrarBitacora(db, "conteos_fisicos", id, "ELIMINAR", { id_conteo_fisico: id });
    return { status: 204 };
  }

  throw new MockError(405, "Método no permitido");
}

function handleMovimientos(db: MockDatabase, method: string, rest: string[], body: Row): MockResult {
  const rows = table(db, "movimientos_inventario");

  if (rest.length === 2 && rest[0] === "articulo") {
    if (method !== "GET") throw new MockError(405, "Método no permitido");
    const articuloId = parseIdSegment(rest[1], "Artículo");
    getRow(db, "articulos", articuloId, "Artículo");
    return jsonOk(
      rows
        .filter((row) => row.articulo_id === articuloId)
        .sort((a, b) => b.id_movimiento_inventario - a.id_movimiento_inventario),
    );
  }

  if (rest.length === 0) {
    if (method === "GET") {
      return jsonOk([...rows].sort((a, b) => b.id_movimiento_inventario - a.id_movimiento_inventario));
    }
    if (method === "POST") {
      const articulo = getRow(db, "articulos", body.articulo_id, "Artículo");
      const tipo = getRow(db, "tipos_movimiento", body.tipo_movimiento_id, "Tipo de movimiento");
      const entrada = num(body.cantidad_entrada);
      const salida = num(body.cantidad_salida);
      if (entrada < 0 || salida < 0) {
        throw new MockError(400, "Las cantidades no pueden ser negativas");
      }
      if (entrada === 0 && salida === 0) {
        throw new MockError(400, "El movimiento debe registrar una entrada o una salida");
      }
      if (tipo.naturaleza === "ENTRADA" && salida > 0) {
        throw new MockError(400, "Un movimiento de entrada no puede registrar salidas");
      }
      if (tipo.naturaleza === "SALIDA" && entrada > 0) {
        throw new MockError(400, "Un movimiento de salida no puede registrar entradas");
      }
      const fecha = validateDate(body.fecha_movimiento ?? today(), "La fecha del movimiento");
      const costo = body.costo_unitario === undefined ? num(articulo.costo_unitario) : num(body.costo_unitario);
      if (costo < 0) throw new MockError(400, "El costo unitario no puede ser negativo");
      const row = registrarMovimiento(db, {
        articulo_id: articulo.id_articulo,
        tipo_movimiento_id: tipo.id_tipo_movimiento,
        fecha_movimiento: fecha,
        cantidad_entrada: entrada,
        cantidad_salida: salida,
        costo_unitario: costo,
        referencia_tabla: optionalString(body.referencia_tabla),
        referencia_id: optionalId(body.referencia_id),
        notas: optionalString(body.notas),
      });
      registrarBitacora(db, "movimientos_inventario", row.id_movimiento_inventario, "INSERTAR", row);
      return jsonOk(row, 201);
    }
    throw new MockError(405, "Método no permitido");
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");
  const id = parseIdSegment(rest[0], "Movimiento");
  if (method === "GET") return jsonOk(getRow(db, "movimientos_inventario", id, "Movimiento"));
  throw new MockError(405, "Método no permitido");
}

function handleBitacora(
  db: MockDatabase,
  method: string,
  rest: string[],
  body: Row,
  searchParams: URLSearchParams,
): MockResult {
  const rows = table(db, "bitacora_auditoria");

  if (rest.length === 0) {
    if (method === "GET") {
      const tabla = searchParams.get("tabla_afectada");
      const registro = searchParams.get("registro_id");
      const accion = searchParams.get("accion_auditoria_id");
      const filtered = rows.filter((row) => {
        if (tabla && row.tabla_afectada !== tabla) return false;
        if (registro && row.registro_id !== Number(registro)) return false;
        if (accion && row.accion_auditoria_id !== Number(accion)) return false;
        return true;
      });
      return jsonOk(
        filtered.sort(
          (a, b) => new Date(b.ocurrido_en).getTime() - new Date(a.ocurrido_en).getTime(),
        ),
      );
    }
    if (method === "POST") {
      const tabla = requireString(body.tabla_afectada, "La tabla afectada", 80);
      const registroId = requireId(body.registro_id, "El registro");
      const accion = getRow(db, "acciones_auditoria", body.accion_auditoria_id, "Acción de auditoría");
      const row = insertRow(db, "bitacora_auditoria", {
        tabla_afectada: tabla,
        registro_id: registroId,
        accion_auditoria_id: accion.id_accion_auditoria,
        usuario_nombre: optionalString(body.usuario_nombre),
        datos_anteriores: body.datos_anteriores ?? null,
        datos_nuevos: body.datos_nuevos ?? null,
        ocurrido_en: isoNow(),
      });
      return jsonOk(row, 201);
    }
    throw new MockError(405, "Método no permitido");
  }

  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");
  const id = parseIdSegment(rest[0], "Registro de bitácora");
  if (method === "GET") return jsonOk(getRow(db, "bitacora_auditoria", id, "Registro de bitácora"));
  throw new MockError(405, "Método no permitido");
}

function handleUsers(db: MockDatabase, method: string, rest: string[], body: Row): MockResult {
  const rows = table(db, "users");
  if (rest.length === 0) {
    if (method !== "POST") throw new MockError(405, "Método no permitido");
    const name = requireString(body.name, "El nombre", 120);
    const email = requireString(body.email, "El correo", 120);
    const row = {
      id: crypto.randomUUID(),
      name,
      email,
    };
    rows.push(row);
    return jsonOk(row, 201);
  }
  if (rest.length > 1) throw new MockError(404, "Ruta no encontrada");
  if (method !== "GET") throw new MockError(405, "Método no permitido");
  const user = rows.find((row) => row.id === rest[0]);
  if (!user) throw new MockError(404, `Usuario con id ${rest[0]} no encontrado`);
  return jsonOk(user);
}

/* -------------------------------- Entry point ------------------------------- */

export async function handleMockRequest(
  method: string,
  pathSegments: string[],
  searchParams: URLSearchParams,
  body: unknown,
): Promise<MockResult> {
  const db = getDb();
  const segments = pageSegments(pathSegments);
  const payload: Row = body && typeof body === "object" ? (body as Row) : {};

  try {
    if (segments.length === 0) {
      return jsonOk({ status: "ok", backend: "demo" });
    }

    const [resource, ...rest] = segments;
    const upperMethod = method.toUpperCase();

    if (resource === "health") {
      return jsonOk({ status: "ok", backend: "demo" });
    }

    if (resource === "auth") {
      if (rest.length === 1 && rest[0] === "login" && upperMethod === "POST") {
        const email = requireString(payload.email, "El correo", 254).trim().toLowerCase();
        const password = requireString(payload.password, "La contraseña", 128);
        if (!email.includes("@") || password.length < 8) {
          throw new MockError(401, "Correo o contraseña incorrectos");
        }
        return jsonOk({
          access_token: "demo-session-token",
          token_type: "Bearer",
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id: 1, nombre: "Usuario de demostración", email },
        });
      }
      if (rest.length === 1 && rest[0] === "me" && upperMethod === "GET") {
        return jsonOk({ id: 1, nombre: "Usuario de demostración", email: "demo@funeraria.local" });
      }
      throw new MockError(404, "Ruta de autenticación no encontrada");
    }

    if (resource === "users") {
      return handleUsers(db, upperMethod, rest, payload);
    }

    const simple = SIMPLE_RESOURCES[resource];
    if (simple) {
      return handleCatalogOrProvider(db, resource, simple, upperMethod, rest, payload);
    }

    switch (resource) {
      case "articulos":
        return handleArticulos(db, upperMethod, rest, payload);
      case "paquetes":
        return handlePaquetes(db, upperMethod, rest, payload);
      case "compras":
        return handleCompras(db, upperMethod, rest, payload);
      case "ventas":
        return handleVentas(db, upperMethod, rest, payload);
      case "servicios_funerarios":
        return handleServicios(db, upperMethod, rest, payload);
      case "conteos_fisicos":
        return handleConteos(db, upperMethod, rest, payload);
      case "movimientos_inventario":
        return handleMovimientos(db, upperMethod, rest, payload);
      case "bitacora_auditoria":
        return handleBitacora(db, upperMethod, rest, payload, searchParams);
      default:
        throw new MockError(404, `Recurso "${resource}" no encontrado`);
    }
  } catch (error) {
    if (error instanceof MockError) {
      return { status: error.status, body: { error: error.message } };
    }
    console.error("[v0] Error en el backend de demostración:", error);
    return {
      status: 500,
      body: { error: "Error interno en el backend de demostración" },
    };
  }
}
