use std::sync::Arc;

use crate::domain::{
    entities::tipos_proveedor::{ActualizarTipoProveedor, NuevoTipoProveedor, TiposProveedor},
    errors::DomainError,
    repositories::tipos_proveedor_repository::TipoProveedorRepository,
};

const MAX_CODIGO_LEN: usize = 30;
const MAX_NOMBRE_LEN: usize = 80;
const MAX_DESCRIPCION_LEN: usize = 500;

pub struct TipoProveedorCase {
    repository: Arc<dyn TipoProveedorRepository>,
}

impl TipoProveedorCase {
    pub fn new(repository: Arc<dyn TipoProveedorRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<TiposProveedor>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id_tipo_proveedor: i64) -> Result<TiposProveedor, DomainError> {
        Self::validar_id(id_tipo_proveedor)?;

        self.repository
            .get_by_id(id_tipo_proveedor)
            .await?
            .ok_or_else(|| {
                DomainError::NotFound(format!(
                    "Tipo de proveedor con id {id_tipo_proveedor} no encontrado"
                ))
            })
    }

    pub async fn create(
        &self,
        mut data: NuevoTipoProveedor,
    ) -> Result<NuevoTipoProveedor, DomainError> {
        data.codigo = Self::normalizar_y_validar_codigo(&data.codigo)?;
        data.nombre = Self::normalizar_y_validar_nombre(&data.nombre)?;
        data.descripcion = Self::normalizar_y_validar_descripcion(data.descripcion)?;

        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id_tipo_proveedor: i64,
        mut data: ActualizarTipoProveedor,
    ) -> Result<ActualizarTipoProveedor, DomainError> {
        Self::validar_id(id_tipo_proveedor)?;

        data.codigo = Self::normalizar_y_validar_codigo(&data.codigo)?;
        data.nombre = Self::normalizar_y_validar_nombre(&data.nombre)?;
        data.descripcion = Self::normalizar_y_validar_descripcion(data.descripcion)?;

        self.repository
            .update(id_tipo_proveedor, data)
            .await?
            .ok_or_else(|| {
                DomainError::NotFound(format!(
                    "Tipo de proveedor con id {id_tipo_proveedor} no encontrado"
                ))
            })
    }

    pub async fn delete(&self, id_tipo_proveedor: i64) -> Result<(), DomainError> {
        Self::validar_id(id_tipo_proveedor)?;

        let eliminado = self.repository.delete(id_tipo_proveedor).await?;
        if !eliminado {
            return Err(DomainError::NotFound(format!(
                "Tipo de proveedor con id {id_tipo_proveedor} no encontrado"
            )));
        }

        Ok(())
    }

    pub async fn soft_delete(&self, id_tipo_proveedor: i64) -> Result<TiposProveedor, DomainError> {
        Self::validar_id(id_tipo_proveedor)?;

        self.repository
            .soft_delete(id_tipo_proveedor)
            .await?
            .ok_or_else(|| {
                DomainError::NotFound(format!(
                    "Tipo de proveedor con id {id_tipo_proveedor} no encontrado"
                ))
            })
    }

    // --- Helpers de validación y normalización ---

    fn validar_id(id: i64) -> Result<(), DomainError> {
        if id <= 0 {
            return Err(DomainError::Validation(
                "El ID del tipo de proveedor debe ser mayor a 0".into(),
            ));
        }
        Ok(())
    }

    fn normalizar_y_validar_codigo(codigo: &str) -> Result<String, DomainError> {
        let codigo = codigo.trim().to_uppercase();

        if codigo.is_empty() {
            return Err(DomainError::Validation("El código es obligatorio".into()));
        }
        if codigo.chars().count() > MAX_CODIGO_LEN {
            return Err(DomainError::Validation(
                "El código no puede superar los 30 caracteres".into(),
            ));
        }
        if !codigo
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
        {
            return Err(DomainError::Validation(
                "El código solo puede contener letras sin tilde, números, guiones (-) y guiones bajos (_)"
                    .into(),
            ));
        }

        Ok(codigo)
    }

    fn normalizar_y_validar_nombre(nombre: &str) -> Result<String, DomainError> {
        let nombre = nombre.split_whitespace().collect::<Vec<_>>().join(" ");

        if nombre.is_empty() {
            return Err(DomainError::Validation("El nombre es obligatorio".into()));
        }
        if nombre.chars().count() < 2 {
            return Err(DomainError::Validation(
                "El nombre debe tener al menos 2 caracteres".into(),
            ));
        }
        if nombre.chars().count() > MAX_NOMBRE_LEN {
            return Err(DomainError::Validation(
                "El nombre no puede superar los 80 caracteres".into(),
            ));
        }

        Ok(nombre)
    }

    fn normalizar_y_validar_descripcion(
        descripcion: Option<String>,
    ) -> Result<Option<String>, DomainError> {
        let descripcion = descripcion
            .map(|d| d.trim().to_string())
            .filter(|d| !d.is_empty());

        if let Some(ref texto) = descripcion {
            if texto.chars().count() > MAX_DESCRIPCION_LEN {
                return Err(DomainError::Validation(
                    "La descripción no puede superar los 500 caracteres".into(),
                ));
            }
        }

        Ok(descripcion)
    }
}