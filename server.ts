import "dotenv/config";
import {
  CompraUseCase,
  ProveedorUseCase,
  TipoProveedorUseCase,
  UserUseCase,
} from "./src/application/useCases.js";
import {
  InMemoryComprasRepository,
  InMemoryProveedoresRepository,
  InMemoryTiposProveedorRepository,
  InMemoryUserRepository,
} from "./src/infrastructure/inMemoryRepos.js";
import { createApp } from "./src/presentation/router.js";

const host = process.env.SERVER_HOST || "0.0.0.0";
const port = Number(process.env.SERVER_PORT || process.env.PORT || 3000);

// 1. Infraestructura (in-memory stubs replacing PostgreSQL pool)
if (process.env.DATABASE_URL) {
  console.warn(
    "[AI Studio] DATABASE_URL configured, using in-memory repositories in this runtime."
  );
}
const userRepo = new InMemoryUserRepository();
const proveedoresRepo = new InMemoryProveedoresRepository();
const comprasRepo = new InMemoryComprasRepository();
const tiposProveedorRepo = new InMemoryTiposProveedorRepository();

// 2. Aplicación (Casos de uso)
const userUseCase = new UserUseCase(userRepo);
const proveedorUseCase = new ProveedorUseCase(proveedoresRepo);
const compraUseCase = new CompraUseCase(comprasRepo);
const tipoProveedorUseCase = new TipoProveedorUseCase(tiposProveedorRepo);

// 3. Presentación (Servidor HTTP)
const app = createApp({
  userUseCase,
  proveedorUseCase,
  compraUseCase,
  tipoProveedorUseCase,
});

const server = app.listen(port, host, () => {
  console.log(`Servidor escuchando en http://${host}:${port}`);
});

const shutdown = () => {
  console.log("Señal de apagado recibida, cerrando servidor...");
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
