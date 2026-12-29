#[derive(Debug, Clone)]
pub struct AuthUser {
    pub id: i64,
    pub nombre: String,
    pub email: String,
    pub password_hash: String,
    pub activo: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct AuthUserIdentity {
    pub id: i64,
    pub nombre: String,
    pub email: String,
}

impl From<&AuthUser> for AuthUserIdentity {
    fn from(user: &AuthUser) -> Self {
        Self {
            id: user.id,
            nombre: user.nombre.clone(),
            email: user.email.clone(),
        }
    }
}
