use tokio::net::TcpListener;
use tokio::signal;

use crate::{
    config::config::AppConfig,
    presentation::{routes::routers::create_router, state::AppState},
};

pub struct HttpServer {
    config: AppConfig,
    state: AppState,
}

impl HttpServer {
    pub fn new(config: AppConfig, state: AppState) -> Self {
        Self { config, state }
    }

    pub async fn run(self) -> std::io::Result<()> {
        //verificar que la conexion a base de  datos es correcto
        let pool_db = self.config.crear_pool();
        let app = create_router(self.state);
        let addr = self.config.server_addr();
        let listener = TcpListener::bind(&addr).await?;

        tracing::info!("Servidor escuchando en http://{addr}");
        print!("servidor esuchando en {addr}");

        axum::serve(listener, app)
            .with_graceful_shutdown(shutdown_signal())
            .await
    }
}

async fn shutdown_signal() {
    let ctrl_c = async {
        signal::ctrl_c().await.expect("No se pudo instalar el manejador Ctrl+C");
    };

    #[cfg(unix)]
    let terminate = async {
        signal::unix::signal(signal::unix::SignalKind::terminate())
            .expect("No se pudo instalar el manejador SIGTERM")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }

    tracing::info!("Señal de apagado recibida, cerrando servidor...");
}