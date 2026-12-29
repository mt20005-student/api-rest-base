mod application;
mod config;
mod domain;
mod infrastructure;
mod presentation;

use std::sync::Arc;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{
    application::use_cases::{
        accion_auditoria_use_case::AccionAuditoriaUseCase, articulo_use_case::ArticuloUseCase,
        auth_use_case::AuthUseCase, bitacora_auditoria_use_case::BitacoraAuditoriaUseCase,
        categoria_articulo_use_case::CategoriaArticuloUseCase, compra_use_case::CompraUseCase,
        conteo_fisico_use_case::ConteoFisicoUseCase,
        estado_servicio_use_case::EstadoServicioUseCase,
        movimiento_inventario_use_case::MovimientoInventarioUseCase,
        paquete_use_case::PaqueteUseCase, proveedor_use_case::ProveedorUseCase,
        servicio_funerario_use_case::ServicioFunerarioUseCase,
        tipo_documento_use_case::TipoDocumentoUseCase,
        tipo_movimiento_use_case::TipoMovimientoUseCase,
        tipos_proveedor_use_case::TipoProveedorCase, unidad_medida_use_case::UnidadMedidaUseCase,
        user_use_case::UserUseCase, venta_use_case::VentaUseCase,
    },
    config::config::AppConfig,
    infrastructure::{
        auth::{Argon2PasswordService, JwtTokenService},
        persistence::{
            accion_auditoria_crud::AccionesAuditoriaRepository, articulo_crud::ArticulosRepository,
            auth_repository_pg::AuthRepositoryPg,
            bitacora_auditoria_crud::BitacoraAuditoriaRepositoryPg,
            categoria_articulo_crud::CategoriasArticuloRepository, compra_crud::ComprasRepository,
            conteo_fisico_crud::ConteosFisicosRepository,
            estado_servicio_crud::EstadosServicioRepository,
            in_memory_user_repo::InMemoryUserRepository,
            movimiento_inventario_crud::MovimientosInventarioRepository,
            paquete_crud::PaquetesRepository, proveedor_crud::ProveedoresRepository,
            servicio_funerario_crud::ServiciosFunerariosRepository,
            tipo_documento_crud::TiposDocumentoRepository,
            tipo_movimiento_crud::TiposMovimientoRepository,
            tipo_proveedor_crud::TiposProveedorRepository,
            unidad_medida_crud::UnidadesMedidaRepository, venta_crud::VentasRepository,
        },
    },
    presentation::{server::HttpServer, state::AppState},
};

#[tokio::main]
async fn main() -> std::io::Result<()> {
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "api_rest_base=debug,tower_http=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = AppConfig::from_env();

    let pool_db = config
        .crear_pool()
        .await
        .expect("No se pudo conectar a la base de datos");

    // 1. Infraestructura
    let user_repo = Arc::new(InMemoryUserRepository::default());
    let auth_repo = Arc::new(AuthRepositoryPg::new(pool_db.clone()));
    let password_service = Arc::new(Argon2PasswordService);
    let token_service = Arc::new(JwtTokenService::new(
        config.jwt_secret.clone(),
        config.jwt_expiration_seconds,
    ));
    let tipo_proveedor_repo = Arc::new(TiposProveedorRepository::new(pool_db.clone()));
    let categoria_articulo_repo = Arc::new(CategoriasArticuloRepository::new(pool_db.clone()));
    let unidad_medida_repo = Arc::new(UnidadesMedidaRepository::new(pool_db.clone()));
    let tipo_documento_repo = Arc::new(TiposDocumentoRepository::new(pool_db.clone()));
    let estado_servicio_repo = Arc::new(EstadosServicioRepository::new(pool_db.clone()));
    let tipo_movimiento_repo = Arc::new(TiposMovimientoRepository::new(pool_db.clone()));
    let accion_auditoria_repo = Arc::new(AccionesAuditoriaRepository::new(pool_db.clone()));
    let proveedor_repo = Arc::new(ProveedoresRepository::new(pool_db.clone()));
    let articulo_repo = Arc::new(ArticulosRepository::new(pool_db.clone()));
    let paquete_repo = Arc::new(PaquetesRepository::new(pool_db.clone()));
    let compra_repo = Arc::new(ComprasRepository::new(pool_db.clone()));
    let servicio_funerario_repo = Arc::new(ServiciosFunerariosRepository::new(pool_db.clone()));
    let venta_repo = Arc::new(VentasRepository::new(pool_db.clone()));
    let conteo_fisico_repo = Arc::new(ConteosFisicosRepository::new(pool_db.clone()));
    let movimiento_inventario_repo =
        Arc::new(MovimientosInventarioRepository::new(pool_db.clone()));
    let bitacora_auditoria_repo = Arc::new(BitacoraAuditoriaRepositoryPg::new(pool_db.clone()));

    // 2. Aplicación (Casos de uso)
    let state = AppState {
        auth_use_case: Arc::new(AuthUseCase::new(
            auth_repo,
            password_service,
            token_service,
            config.auth_bootstrap_key.clone(),
        )),
        user_use_case: Arc::new(UserUseCase::new(user_repo)),
        tipo_proveedor_use_case: Arc::new(TipoProveedorCase::new(tipo_proveedor_repo)),
        categoria_articulo_use_case: Arc::new(CategoriaArticuloUseCase::new(
            categoria_articulo_repo,
        )),
        unidad_medida_use_case: Arc::new(UnidadMedidaUseCase::new(unidad_medida_repo)),
        tipo_documento_use_case: Arc::new(TipoDocumentoUseCase::new(tipo_documento_repo)),
        estado_servicio_use_case: Arc::new(EstadoServicioUseCase::new(estado_servicio_repo)),
        tipo_movimiento_use_case: Arc::new(TipoMovimientoUseCase::new(tipo_movimiento_repo)),
        accion_auditoria_use_case: Arc::new(AccionAuditoriaUseCase::new(accion_auditoria_repo)),
        proveedor_use_case: Arc::new(ProveedorUseCase::new(proveedor_repo)),
        articulo_use_case: Arc::new(ArticuloUseCase::new(articulo_repo)),
        paquete_use_case: Arc::new(PaqueteUseCase::new(paquete_repo)),
        compra_use_case: Arc::new(CompraUseCase::new(compra_repo)),
        servicio_funerario_use_case: Arc::new(ServicioFunerarioUseCase::new(
            servicio_funerario_repo,
        )),
        venta_use_case: Arc::new(VentaUseCase::new(venta_repo)),
        conteo_fisico_use_case: Arc::new(ConteoFisicoUseCase::new(conteo_fisico_repo)),
        movimiento_inventario_use_case: Arc::new(MovimientoInventarioUseCase::new(
            movimiento_inventario_repo,
        )),
        bitacora_auditoria_use_case: Arc::new(BitacoraAuditoriaUseCase::new(
            bitacora_auditoria_repo,
        )),
    };

    // 3. Presentación (Servidor)
    let server = HttpServer::new(config, state);
    server.run().await
}
