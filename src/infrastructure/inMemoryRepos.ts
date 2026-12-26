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

// In-memory repositories replacing PostgreSQL/SQLx pools (data resets on container restart)

export class InMemoryUserRepository {
  private readonly store = new Map<string, User>();

  async create(user: User): Promise<User> {
    for (const existing of this.store.values()) {
      if (existing.email === user.email) {
        throw DomainError.conflicto("El email ya está registrado");
      }
    }
    this.store.set(user.id, { ...user });
    return { ...user };
  }

  async findById(id: string): Promise<User | null> {
    const found = this.store.get(id);
    return found ? { ...found } : null;
  }
}

export class InMemoryTiposProveedorRepository {
  private readonly store = new Map<number, TipoProveedor>();
  private nextId = 1;

  constructor() {
    // Seed initial catalog rows from base.sql
    const now = new Date().toISOString();
    const seeds: Array<{ codigo: string; nombre: string; descripcion: string }> = [
      {
        codigo: "LOCAL",
        nombre: "Local",
        descripcion: "Proveedor ubicado dentro del país/zona local",
      },
      {
        codigo: "NACIONAL",
        nombre: "Nacional",
        descripcion: "Proveedor a nivel nacional",
      },
      {
        codigo: "EXTRANJERO",
        nombre: "Extranjero",
        descripcion: "Proveedor de importación",
      },
    ];

    for (const seed of seeds) {
      const id = this.nextId++;
      this.store.set(id, {
        id_tipo_proveedor: id,
        codigo: seed.codigo,
        nombre: seed.nombre,
        descripcion: seed.descripcion,
        activo: true,
        creado_en: now,
      });
    }
  }

  async getAll(): Promise<TipoProveedor[]> {
    return Array.from(this.store.values()).map((item) => ({ ...item }));
  }

  async getById(id: number): Promise<TipoProveedor | null> {
    const found = this.store.get(id);
    return found ? { ...found } : null;
  }

  async create(data: NuevoTipoProveedor): Promise<TipoProveedor> {
    for (const existing of this.store.values()) {
      if (existing.codigo === data.codigo) {
        throw DomainError.conflicto(
          "Ya existe un tipo de proveedor registrado con ese código"
        );
      }
      if (existing.nombre.toLowerCase() === data.nombre.toLowerCase()) {
        throw DomainError.conflicto(
          "Ya existe un tipo de proveedor registrado con ese nombre"
        );
      }
    }

    const id = this.nextId++;
    const record: TipoProveedor = {
      id_tipo_proveedor: id,
      codigo: data.codigo,
      nombre: data.nombre,
      descripcion: data.descripcion ?? null,
      activo: data.activo ?? true,
      creado_en: new Date().toISOString(),
    };
    this.store.set(id, record);
    return { ...record };
  }

  async update(
    id: number,
    data: ActualizarTipoProveedor
  ): Promise<TipoProveedor | null> {
    const existing = this.store.get(id);
    if (!existing) return null;

    for (const [otherId, other] of this.store.entries()) {
      if (otherId === id) continue;
      if (other.codigo === data.codigo) {
        throw DomainError.conflicto(
          "Ya existe un tipo de proveedor registrado con ese código"
        );
      }
      if (other.nombre.toLowerCase() === data.nombre.toLowerCase()) {
        throw DomainError.conflicto(
          "Ya existe un tipo de proveedor registrado con ese nombre"
        );
      }
    }

    const updated: TipoProveedor = {
      ...existing,
      codigo: data.codigo,
      nombre: data.nombre,
      descripcion:
        data.descripcion !== undefined ? data.descripcion : existing.descripcion,
      activo: data.activo !== undefined ? data.activo : existing.activo,
    };
    this.store.set(id, updated);
    return { ...updated };
  }

  async delete(id: number): Promise<boolean> {
    return this.store.delete(id);
  }

  async softDelete(id: number): Promise<TipoProveedor | null> {
    const existing = this.store.get(id);
    if (!existing) return null;
    const updated: TipoProveedor = { ...existing, activo: false };
    this.store.set(id, updated);
    return { ...updated };
  }
}

export class InMemoryProveedoresRepository {
  private readonly store = new Map<number, Proveedor>();
  private nextId = 1;

  async getAll(): Promise<Proveedor[]> {
    return Array.from(this.store.values()).map((item) => ({ ...item }));
  }

  async getById(id: number): Promise<Proveedor | null> {
    const found = this.store.get(id);
    return found ? { ...found } : null;
  }

  async create(data: NuevoProveedor): Promise<Proveedor> {
    for (const existing of this.store.values()) {
      if (existing.nrc === data.nrc) {
        throw DomainError.conflicto(
          "Ya existe un proveedor registrado con ese NRC"
        );
      }
    }

    const now = new Date().toISOString();
    const id = this.nextId++;
    const record: Proveedor = {
      id_proveedor: id,
      nrc: data.nrc,
      nombre: data.nombre,
      tipo_proveedor_id: data.tipo_proveedor_id,
      telefono: data.telefono ?? null,
      correo: data.correo ?? null,
      direccion: data.direccion ?? null,
      activo: data.activo ?? true,
      creado_en: now,
      actualizado_en: now,
    };
    this.store.set(id, record);
    return { ...record };
  }

  async update(id: number, data: ActualizarProveedor): Promise<Proveedor | null> {
    const existing = this.store.get(id);
    if (!existing) return null;

    for (const [otherId, other] of this.store.entries()) {
      if (otherId !== id && other.nrc === data.nrc) {
        throw DomainError.conflicto(
          "Ya existe un proveedor registrado con ese NRC"
        );
      }
    }

    const updated: Proveedor = {
      ...existing,
      nrc: data.nrc,
      nombre: data.nombre,
      tipo_proveedor_id: data.tipo_proveedor_id ?? existing.tipo_proveedor_id,
      telefono: data.telefono !== undefined ? data.telefono : existing.telefono,
      correo: data.correo !== undefined ? data.correo : existing.correo,
      direccion:
        data.direccion !== undefined ? data.direccion : existing.direccion,
      activo: data.activo !== undefined ? data.activo : existing.activo,
      actualizado_en: new Date().toISOString(),
    };
    this.store.set(id, updated);
    return { ...updated };
  }

  async delete(id: number): Promise<boolean> {
    return this.store.delete(id);
  }

  async softDelete(id: number): Promise<Proveedor | null> {
    const existing = this.store.get(id);
    if (!existing) return null;
    const updated: Proveedor = {
      ...existing,
      activo: false,
      actualizado_en: new Date().toISOString(),
    };
    this.store.set(id, updated);
    return { ...updated };
  }
}

export class InMemoryComprasRepository {
  private readonly store = new Map<number, Compra>();
  private nextId = 1;

  async getAll(): Promise<Compra[]> {
    return Array.from(this.store.values()).map((item) => ({ ...item }));
  }

  async getById(id: number): Promise<Compra | null> {
    const found = this.store.get(id);
    return found ? { ...found } : null;
  }

  async create(
    data: Omit<NuevaCompra, "total_compra"> & {
      tipo_proveedor: string;
      observaciones: string | null;
      total_compra: number;
      creado_en: string;
    }
  ): Promise<Compra> {
    for (const existing of this.store.values()) {
      if (existing.numero_ccf === data.numero_ccf) {
        throw DomainError.conflicto(
          "Ya existe una compra registrada con ese ccf"
        );
      }
    }

    const id = this.nextId++;
    const record: Compra = {
      id_compra: id,
      numero_ccf: data.numero_ccf,
      fecha_compra: data.fecha_compra,
      proveedor_id: data.proveedor_id,
      tipo_proveedor: data.tipo_proveedor,
      observaciones: data.observaciones,
      total_compra: data.total_compra,
      creado_en: data.creado_en,
    };
    this.store.set(id, record);
    return { ...record };
  }

  async update(id: number, data: ActualizarCompra): Promise<Compra | null> {
    const existing = this.store.get(id);
    if (!existing) return null;

    for (const [otherId, other] of this.store.entries()) {
      if (otherId !== id && other.numero_ccf === data.numero_ccf) {
        throw DomainError.conflicto(
          "Ya existe una compra registrada con ese ccf"
        );
      }
    }

    const updated: Compra = {
      ...existing,
      numero_ccf: data.numero_ccf,
      fecha_compra: data.fecha_compra ?? existing.fecha_compra,
      proveedor_id: data.proveedor_id ?? existing.proveedor_id,
      tipo_proveedor: data.tipo_proveedor ?? existing.tipo_proveedor,
      observaciones:
        data.observaciones !== undefined
          ? data.observaciones
          : existing.observaciones,
      total_compra:
        data.total_compra !== undefined
          ? Number(data.total_compra)
          : existing.total_compra,
    };
    this.store.set(id, updated);
    return { ...updated };
  }

  async delete(id: number): Promise<boolean> {
    return this.store.delete(id);
  }
}
