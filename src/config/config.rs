use sqlx::postgres::PgPoolOptions;
use sqlx::{Error, PgPool};
use std::env;

#[derive(Clone, Debug)]
pub struct AppConfig {
    pub host: String,
    pub port: u16,
    pub database_url: String,
    pub jwt_secret: String,
    pub jwt_expiration_seconds: usize,
    pub auth_bootstrap_key: Option<String>,
}

impl AppConfig {
    pub fn from_env() -> Self {
        dotenvy::dotenv().ok();

        let host = env::var("SERVER_HOST").unwrap_or_else(|_| "0.0.0.0".to_string());

        let port = env::var("SERVER_PORT")
            .unwrap_or_else(|_| "3000".to_string())
            .parse::<u16>()
            .expect("SERVER_PORT debe ser un número válido");

        let database_url =
            env::var("DATABASE_URL").expect("DATABASE_URL NO ESTA CONFIGURADO EN EL .env");
        let jwt_secret = env::var("JWT_SECRET").expect(
            "JWT_SECRET debe configurarse con un secreto aleatorio de al menos 32 caracteres",
        );
        assert!(
            jwt_secret.as_bytes().len() >= 32,
            "JWT_SECRET debe tener al menos 32 bytes"
        );
        let jwt_expiration_seconds = env::var("JWT_EXPIRATION_SECONDS")
            .unwrap_or_else(|_| "3600".to_string())
            .parse::<usize>()
            .expect("JWT_EXPIRATION_SECONDS debe ser un entero positivo");
        assert!(
            jwt_expiration_seconds > 0,
            "JWT_EXPIRATION_SECONDS debe ser mayor que cero"
        );
        let auth_bootstrap_key = env::var("AUTH_BOOTSTRAP_KEY").ok();

        Self {
            host,
            port,
            database_url,
            jwt_secret,
            jwt_expiration_seconds,
            auth_bootstrap_key,
        }
    }

    pub fn server_addr(&self) -> String {
        format!("{}:{}", self.host, self.port)
    }

    pub async fn crear_pool(&self) -> Result<PgPool, Error> {
        PgPoolOptions::new()
            .max_connections(5)
            .connect(&self.database_url)
            .await
    }
}
