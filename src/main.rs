mod application;
mod config;
mod domain;
mod infrastructure;
mod presentation;

use std::sync::Arc;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};
use crate::{
    
    application::
        {   use_cases::user_use_case::UserUseCase, 
            use_cases::proveedor_use_case::ProveedorUseCase,
            use_cases::compra_use_case::CompraUseCase,
            use_cases::tipos_proveedor_use_case::TipoProveedorCase,
        }, 
    config::config::AppConfig, 
    infrastructure::persistence::in_memory_user_repo::InMemoryUserRepository,
    infrastructure::persistence::proveedor_crud::ProveedoresRepository,
    infrastructure::persistence::compra_crud::ComprasRepository,
    infrastructure::persistence::tipo_proveedor_crud::TiposProveedorRepository,
    presentation::{server::HttpServer, state::AppState},
};

#[tokio::main]
async fn main() -> std::io::Result<()> {
    
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::try_from_default_env()
            .unwrap_or_else(|_| "rust_clean_api=debug,tower_http=debug".into()))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = AppConfig::from_env();

    //verificar que la conexion a base de  datos es correcto
    let pool_db = config.crear_pool()
        .await
        .expect("No se pudo conectar a la base de datos");
        
    // 1. Infraestructura
    //cada repositorio recibe un clon barato del mismo pool
    let user_repo = Arc::new(InMemoryUserRepository::default());
    let proveedores_repo = Arc::new(ProveedoresRepository::new(pool_db.clone()));
    let compra_repo = Arc::new(ComprasRepository::new(pool_db.clone()));
    let tipo_proveedor_repo= Arc::new(TiposProveedorRepository::new(pool_db.clone()));



    // 2. Aplicación (Casos de uso)
    let user_use_case = Arc::new(UserUseCase::new(user_repo));
    let proveedor_use_case = Arc::new(ProveedorUseCase::new(proveedores_repo));
    let compra_use_case=Arc::new(CompraUseCase::new(compra_repo));
    let tipo_proveedor_use_case = Arc::new(TipoProveedorCase::new(tipo_proveedor_repo));

    // 3. Presentación (Estado y Servidor)
    let state = AppState { 
        user_use_case,
        proveedor_use_case,
        compra_use_case,
        tipo_proveedor_use_case, 
    };
    let server = HttpServer::new(config, state);

    server.run().await
}