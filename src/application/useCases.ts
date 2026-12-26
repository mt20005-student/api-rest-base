import { randomUUID } from "node:crypto";
import {
  ActualizarCompra,
  ActualizarProveedor,
  ActualizarTipoProveedor,
  Compra,
  NuevaCompra,
  NuevoProveedor,
  NuevoTipoProveedor,
  Proveedor,
  TipoProveedor,
  User,
} from "../domain/entities.js";
import { DomainError } from "../domain/errors.js";
import {
  InMemoryComprasRepository,
  InMemoryProveedoresRepository,
  InMemoryTiposProveedorRepository,
  InMemoryUserRepository,
} from "../infrastructure/inMemoryRepos.js";

const TIPOS_PROVEEDOR_VALIDOS = new Set(["LOCAL", "EXTRANJERO"]);
const MAX_TOTAL_COMPRA = 9_999_999_999.99;
const MAX_CODIGO_LEN = 30;
const MAX_NOMBRE_LEN = 80;
const MAX_DESCRIPCION_LEN = 500;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CODIGO_REGEX = /^[A-Z0-9_-]+$/;

function countDecimals(value: number | string): number {
  const str = String(value).trim();
  const normalized = str.includes(".") ? str.replace(/0+$/, "") : str;
  const dotIdx = normalized.indexOf(".");
  if (dotIdx === -1) return 0;
  return normalized.length - dotIdx - 1;
}

export class UserUseCase {
  constructor(private readonly repo: InMemoryUserRepository) {}

  async createUser(name: string, email: string): Promise<User> {
    if (typeof name !== "string" || typeof email !== "string") {
      throw DomainError.validation("Nombre o email inválido");
    }
    if (name.trim().length === 0 || !email.includes("@")) {
      throw DomainError.validation("Nombre o email inválido");
    }

    const user: User = {
      id: randomUUID(),
      name,
      email,
    };

    return this.repo.create(user);
  }

  async getUser(id: string): Promise<User> {
    const user = await this.repo.findById(id);
    if (!user) {
      throw DomainError.notFound(`Usuario ${id} no existe`);
    }
    return user;
  }
}

export class ProveedorUseCase {
  constructor(private readonly repository: InMemoryProveedoresRepository) {}

  async getAll(): Promise<Proveedor[]> {
    return this.repository.getAll();
  }

  async getById(idProveedor: number): Promise<Proveedor> {
    const proveedor = await this.repository.getById(idProveedor);
    if (!proveedor) {
      throw DomainError.notFound(
        `Proveedor con id ${idProveedor} no encontrado`
      );
    }
    return proveedor;
  }

  async create(payload: NuevoProveedor): Promise<Proveedor> {
    const nrc = (payload.nrc ?? "").trim();
    const nombre = (payload.nombre ?? "").trim();
    const tipoProveedorId = Number(payload.tipo_proveedor_id);

    if (!nrc) {
      throw DomainError.validation("El NRC es obligatorio");
    }
    if (!nombre) {
      throw DomainError.validation("El nombre del proveedor es obligatorio");
    }
    if (!Number.isInteger(tipoProveedorId) || tipoProveedorId <= 0) {
      throw DomainError.validation(
        "El id del tipo de proveedor debe de ser un número positivo"
      );
    }

    return this.repository.create({
      ...payload,
      nrc,
      nombre,
      tipo_proveedor_id: tipoProveedorId,
      activo: payload.activo ?? true,
    });
  }

  async update(
    idProveedor: number,
    payload: ActualizarProveedor
  ): Promise<Proveedor> {
    if (!(payload.nrc ?? "").trim()) {
      throw DomainError.validation("El NRC no puede estar vacío");
    }
    if (!(payload.nombre ?? "").trim()) {
      throw DomainError.validation("El nombre no puede estar vacío");
    }

    const updated = await this.repository.update(idProveedor, {
      ...payload,
      nrc: payload.nrc.trim(),
      nombre: payload.nombre.trim(),
    });
    if (!updated) {
      throw DomainError.notFound(
        `Proveedor con id ${idProveedor} no encontrado`
      );
    }
    return updated;
  }

  async delete(idProveedor: number): Promise<void> {
    const deleted = await this.repository.delete(idProveedor);
    if (!deleted) {
      throw DomainError.notFound(
        `Proveedor con id ${idProveedor} no encontrado`
      );
    }
  }

  async softDelete(idProveedor: number): Promise<Proveedor> {
    const updated = await this.repository.softDelete(idProveedor);
    if (!updated) {
      throw DomainError.notFound(
        `Proveedor con id ${idProveedor} no encontrado`
      );
    }
    return updated;
  }
}

export class CompraUseCase {
  constructor(private readonly repository: InMemoryComprasRepository) {}

  async getAll(): Promise<Compra[]> {
    return this.repository.getAll();
  }

  async getById(idCompra: number): Promise<Compra> {
    const compra = await this.repository.getById(idCompra);
    if (!compra) {
      throw DomainError.notFound(`Compra con id ${idCompra} no encontrado`);
    }
    return compra;
  }

  async create(payload: NuevaCompra): Promise<Compra> {
    const numeroCcf = (payload.numero_ccf ?? "").trim();
    let tipoProveedor = (payload.tipo_proveedor ?? "").trim().toUpperCase();
    const rawObs =
      typeof payload.observaciones === "string"
        ? payload.observaciones.trim()
        : "";
    const observaciones = rawObs.length > 0 ? rawObs : null;
    const creadoEn = new Date().toISOString();

    if (!numeroCcf) {
      throw DomainError.validation("El número de CCF es obligatorio");
    }
    if (numeroCcf.length > 60) {
      throw DomainError.validation(
        "El numero de CCF no puede superar los 60 caracteres"
      );
    }

    const fechaCompra = (payload.fecha_compra ?? "").trim();
    if (!ISO_DATE_REGEX.test(fechaCompra)) {
      throw DomainError.validation(
        "La fecha de compra debe tener el formato YYYY-MM-DD"
      );
    }
    const parsedDate = new Date(`${fechaCompra}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime())) {
      throw DomainError.validation("La fecha de compra no es válida");
    }
    const hoy = new Date().toISOString().slice(0, 10);
    if (fechaCompra > hoy) {
      throw DomainError.validation("La fecha de compra no puede ser futura");
    }

    const proveedorId = Number(payload.proveedor_id);
    if (!Number.isInteger(proveedorId) || proveedorId <= 0) {
      throw DomainError.validation(
        "El ID del proveedor debe ser un número positivo"
      );
    }

    if (!tipoProveedor) {
      tipoProveedor = "LOCAL";
    } else if (tipoProveedor.length > 30) {
      throw DomainError.validation(
        "El tipo proveedor no puede superar los 30 caracteres"
      );
    } else if (!TIPOS_PROVEEDOR_VALIDOS.has(tipoProveedor)) {
      throw DomainError.validation(
        "El tipo de proveedor debe ser LOCAL o Extranjero"
      );
    }

    const totalCompra = Number(payload.total_compra);
    if (!Number.isFinite(totalCompra)) {
      throw DomainError.validation("El total de la compra debe ser numérico");
    }
    if (totalCompra < 0) {
      throw DomainError.validation(
        "El total de la compra no puede ser negativo"
      );
    }
    if (countDecimals(payload.total_compra) > 2) {
      throw DomainError.validation(
        "El total de la compra solo puede tener hasta 2 decimales"
      );
    }
    if (totalCompra > MAX_TOTAL_COMPRA) {
      throw DomainError.validation(
        "El total de la compra excede el limite permitido"
      );
    }

    return this.repository.create({
      numero_ccf: numeroCcf,
      fecha_compra: fechaCompra,
      proveedor_id: proveedorId,
      tipo_proveedor: tipoProveedor,
      observaciones,
      total_compra: totalCompra,
      creado_en: creadoEn,
    });
  }

  async update(idCompra: number, payload: ActualizarCompra): Promise<Compra> {
    const numeroCcf = payload.numero_ccf ?? "";
    if (!numeroCcf) {
      throw DomainError.validation("El número de CCF es obligatorio");
    }
    if (numeroCcf.length > 60) {
      throw DomainError.validation(
        "El numero de CCF no puede superar los 60 caracteres"
      );
    }

    const updated = await this.repository.update(idCompra, payload);
    if (!updated) {
      throw DomainError.notFound(`Compra con id ${idCompra} no encontrado`);
    }
    return updated;
  }

  async delete(idCompra: number): Promise<void> {
    const deleted = await this.repository.delete(idCompra);
    if (!deleted) {
      throw DomainError.notFound(`Compra con id ${idCompra} no encontrado`);
    }
  }
}

export class TipoProveedorUseCase {
  constructor(private readonly repository: InMemoryTiposProveedorRepository) {}

  async getAll(): Promise<TipoProveedor[]> {
    return this.repository.getAll();
  }

  async getById(id: number): Promise<TipoProveedor> {
    TipoProveedorUseCase.validarId(id);
    const tipo = await this.repository.getById(id);
    if (!tipo) {
      throw DomainError.notFound(
        `Tipo de proveedor con id ${id} no encontrado`
      );
    }
    return tipo;
  }

  async create(payload: NuevoTipoProveedor): Promise<TipoProveedor> {
    const codigo = TipoProveedorUseCase.normalizarYValidarCodigo(payload.codigo);
    const nombre = TipoProveedorUseCase.normalizarYValidarNombre(payload.nombre);
    const descripcion = TipoProveedorUseCase.normalizarYValidarDescripcion(
      payload.descripcion
    );

    return this.repository.create({
      codigo,
      nombre,
      descripcion,
      activo: payload.activo ?? true,
    });
  }

  async update(
    id: number,
    payload: ActualizarTipoProveedor
  ): Promise<TipoProveedor> {
    TipoProveedorUseCase.validarId(id);

    const codigo = TipoProveedorUseCase.normalizarYValidarCodigo(payload.codigo);
    const nombre = TipoProveedorUseCase.normalizarYValidarNombre(payload.nombre);
    const descripcion =
      payload.descripcion !== undefined
        ? TipoProveedorUseCase.normalizarYValidarDescripcion(payload.descripcion)
        : undefined;

    const updated = await this.repository.update(id, {
      codigo,
      nombre,
      descripcion,
      activo: payload.activo,
    });
    if (!updated) {
      throw DomainError.notFound(
        `Tipo de proveedor con id ${id} no encontrado`
      );
    }
    return updated;
  }

  async delete(id: number): Promise<void> {
    TipoProveedorUseCase.validarId(id);
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw DomainError.notFound(
        `Tipo de proveedor con id ${id} no encontrado`
      );
    }
  }

  async softDelete(id: number): Promise<TipoProveedor> {
    TipoProveedorUseCase.validarId(id);
    const updated = await this.repository.softDelete(id);
    if (!updated) {
      throw DomainError.notFound(
        `Tipo de proveedor con id ${id} no encontrado`
      );
    }
    return updated;
  }

  private static validarId(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      throw DomainError.validation(
        "El ID del tipo de proveedor debe ser mayor a 0"
      );
    }
  }

  private static normalizarYValidarCodigo(raw: string): string {
    const codigo = (raw ?? "").trim().toUpperCase();
    if (!codigo) {
      throw DomainError.validation("El código es obligatorio");
    }
    if (codigo.length > MAX_CODIGO_LEN) {
      throw DomainError.validation("El código no puede superar los 30 caracteres");
    }
    if (!CODIGO_REGEX.test(codigo)) {
      throw DomainError.validation(
        "El código solo puede contener letras sin tilde, números, guiones (-) y guiones bajos (_)"
      );
    }
    return codigo;
  }

  private static normalizarYValidarNombre(raw: string): string {
    const nombre = (raw ?? "").trim().split(/\s+/).filter(Boolean).join(" ");
    if (!nombre) {
      throw DomainError.validation("El nombre es obligatorio");
    }
    if (nombre.length < 2) {
      throw DomainError.validation("El nombre debe tener al menos 2 caracteres");
    }
    if (nombre.length > MAX_NOMBRE_LEN) {
      throw DomainError.validation("El nombre no puede superar los 80 caracteres");
    }
    return nombre;
  }

  private static normalizarYValidarDescripcion(
    raw?: string | null
  ): string | null {
    const trimmed = typeof raw === "string" ? raw.trim() : "";
    if (!trimmed) return null;
    if (trimmed.length > MAX_DESCRIPCION_LEN) {
      throw DomainError.validation(
        "La descripción no puede superar los 500 caracteres"
      );
    }
    return trimmed;
  }
}
