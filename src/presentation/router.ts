import cors from "cors";
import express, { NextFunction, Request, Response, Router } from "express";
import {
  CompraUseCase,
  ProveedorUseCase,
  TipoProveedorUseCase,
  UserUseCase,
} from "../application/useCases.js";
import { DomainError } from "../domain/errors.js";

export interface AppState {
  userUseCase: UserUseCase;
  proveedorUseCase: ProveedorUseCase;
  compraUseCase: CompraUseCase;
  tipoProveedorUseCase: TipoProveedorUseCase;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseNumericId(raw: string, label: string): number {
  if (!/^-?\d+$/.test(raw)) {
    throw DomainError.validation(`El ID de ${label} debe ser un número entero`);
  }
  return Number(raw);
}

export function createApp(state: AppState): express.Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Basic request logging matching tower-http TraceLayer
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = Date.now() - start;
      console.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`
      );
    });
    next();
  });

  app.get("/", (_req: Request, res: Response) => {
    res.json({
      name: "api-rest-base",
      status: "ok",
      storage: "in-memory",
      endpoints: [
        "GET /health",
        "POST /api/v1/users",
        "GET /api/v1/users/:id",
        "GET /api/v1/proveedores",
        "POST /api/v1/proveedores",
        "GET /api/v1/proveedores/:id",
        "PATCH /api/v1/proveedores/:id",
        "GET /api/v1/compras",
        "POST /api/v1/compras",
        "GET /api/v1/compras/:id",
        "PATCH /api/v1/compras/:id",
        "GET /api/v1/tipos_proveedor",
        "POST /api/v1/tipos_proveedor",
        "GET /api/v1/tipos_proveedor/:id",
        "PATCH /api/v1/tipos_proveedor/:id",
      ],
    });
  });

  app.get("/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  const userRoutes = Router();
  userRoutes.post("/", async (req: Request, res: Response) => {
    const user = await state.userUseCase.createUser(
      req.body?.name,
      req.body?.email
    );
    res.status(201).json(user);
  });
  userRoutes.get("/:id", async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!UUID_REGEX.test(id)) {
      throw DomainError.validation("El ID de usuario debe ser un UUID válido");
    }
    const user = await state.userUseCase.getUser(id);
    res.json(user);
  });

  const proveedorRoutes = Router();
  proveedorRoutes.get("/", async (_req: Request, res: Response) => {
    const lista = await state.proveedorUseCase.getAll();
    res.json(lista);
  });
  proveedorRoutes.post("/", async (req: Request, res: Response) => {
    const creado = await state.proveedorUseCase.create(req.body ?? {});
    res.status(201).json(creado);
  });
  proveedorRoutes.get("/:id", async (req: Request, res: Response) => {
    const id = parseNumericId(String(req.params.id), "proveedor");
    const proveedor = await state.proveedorUseCase.getById(id);
    res.json(proveedor);
  });
  proveedorRoutes.patch("/:id", async (req: Request, res: Response) => {
    const id = parseNumericId(String(req.params.id), "proveedor");
    const actualizado = await state.proveedorUseCase.update(id, req.body ?? {});
    res.json(actualizado);
  });

  const compraRoutes = Router();
  compraRoutes.get("/", async (_req: Request, res: Response) => {
    const lista = await state.compraUseCase.getAll();
    res.json(lista);
  });
  compraRoutes.post("/", async (req: Request, res: Response) => {
    const creada = await state.compraUseCase.create(req.body ?? {});
    res.status(201).json(creada);
  });
  compraRoutes.get("/:id", async (req: Request, res: Response) => {
    const id = parseNumericId(String(req.params.id), "compra");
    const compra = await state.compraUseCase.getById(id);
    res.json(compra);
  });
  compraRoutes.patch("/:id", async (req: Request, res: Response) => {
    const id = parseNumericId(String(req.params.id), "compra");
    const actualizada = await state.compraUseCase.update(id, req.body ?? {});
    res.json(actualizada);
  });

  const tipoProveedorRoutes = Router();
  tipoProveedorRoutes.get("/", async (_req: Request, res: Response) => {
    const lista = await state.tipoProveedorUseCase.getAll();
    res.json(lista);
  });
  tipoProveedorRoutes.post("/", async (req: Request, res: Response) => {
    const creado = await state.tipoProveedorUseCase.create(req.body ?? {});
    res.status(201).json(creado);
  });
  tipoProveedorRoutes.get("/:id", async (req: Request, res: Response) => {
    const id = parseNumericId(String(req.params.id), "tipo de proveedor");
    const tipo = await state.tipoProveedorUseCase.getById(id);
    res.json(tipo);
  });
  tipoProveedorRoutes.patch("/:id", async (req: Request, res: Response) => {
    const id = parseNumericId(String(req.params.id), "tipo de proveedor");
    const actualizado = await state.tipoProveedorUseCase.update(
      id,
      req.body ?? {}
    );
    res.json(actualizado);
  });

  const apiV1 = Router();
  apiV1.use("/users", userRoutes);
  apiV1.use("/proveedores", proveedorRoutes);
  apiV1.use("/compras", compraRoutes);
  apiV1.use("/tipos_proveedor", tipoProveedorRoutes);

  app.use("/api/v1", apiV1);

  // Domain & fallback error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DomainError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    if (
      err instanceof SyntaxError &&
      "status" in err &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({ error: "JSON inválido en el cuerpo de la solicitud" });
      return;
    }
    console.error("Error interno no controlado:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  });

  return app;
}
