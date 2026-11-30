mod application;
mod config;
mod domain;
mod infrastructure;
mod presentation;

use std::sync::Arc;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{
    application::use_cases::user_use_case::UserUseCase,
    config::config::AppConfig,
    infrastructure::persistence::in_memory_user_repo::InMemoryUserRepository,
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

    // 1. Infraestructura
    let user_repo = Arc::new(InMemoryUserRepository::default());

    // 2. Aplicación (Casos de uso)
    let user_use_case = Arc::new(UserUseCase::new(user_repo));

    // 3. Presentación (Estado y Servidor)
    let state = AppState { user_use_case };
    let server = HttpServer::new(config, state);

    server.run().await
}