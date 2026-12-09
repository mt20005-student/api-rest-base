use std::env;
use sqlx::postgres::PgPoolOptions;
use sqlx::{PgPool, Error};

#[derive(Clone, Debug)]
pub struct AppConfig {
    pub host: String,
    pub port: u16,
    pub database_url: String,
}

impl AppConfig {
    pub fn from_env() -> Self {
        dotenvy::dotenv().ok();

        let host = env::var("SERVER_HOST")
            .unwrap_or_else(|_| "0.0.0.0".to_string());

        let port = env::var("SERVER_PORT")
            .unwrap_or_else(|_| "3000".to_string())
            .parse::<u16>()
            .expect("SERVER_PORT debe ser un número válido");

        let database_url = env::var("DATABASE_URL")
            .expect("DATABASE_URL NO ESTA CONFIGURADO EN EL .env");

        Self {
            host,
            port,
            database_url,
        }
    }

    pub fn server_addr(&self) -> String {
        return format!("{}:{}", self.host, self.port);
    }

    pub async fn crear_pool(&self) -> Result<PgPool, Error> {
        PgPoolOptions::new()
            .max_connections(5)
            .connect(&self.database_url)
            .await
    }
}