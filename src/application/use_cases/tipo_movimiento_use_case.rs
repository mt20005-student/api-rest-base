use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, validar_id},
    domain::{
        entities::tipos_movimiento::{ActualizarTipoMovimiento, NuevoTipoMovimiento, TipoMovimiento},
        errors::DomainError,
        repositories::tipos_movimiento_repository::TipoMovimientoRepository,
    },
};

const NATURALEZAS_VALIDAS: [&str; 3] = ["ENTRADA", "SALIDA", "MIXTO"];

pub struct TipoMovimientoUseCase {
    repository: Arc<dyn TipoMovimientoRepository>,
}

impl TipoMovimientoUseCase {
    pub fn new(repository: Arc<dyn TipoMovimientoRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<TipoMovimiento>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<TipoMovimiento, DomainError> {
        validar_id(id, "tipo de movimiento")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de movimiento con id {id} no encontrado")))
    }

    pub async fn create(&self, mut data: NuevoTipoMovimiento) -> Result<TipoMovimiento, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        data.naturaleza = data.naturaleza.trim().to_uppercase();
        if !NATURALEZAS_VALIDAS.contains(&data.naturaleza.as_str()) {
            return Err(DomainError::Validation(
                "La naturaleza debe ser ENTRADA, SALIDA o MIXTO".into(),
            ));
        }
        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarTipoMovimiento,
    ) -> Result<TipoMovimiento, DomainError> {
        validar_id(id, "tipo de movimiento")?;
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        data.naturaleza = data.naturaleza.trim().to_uppercase();
        if !NATURALEZAS_VALIDAS.contains(&data.naturaleza.as_str()) {
            return Err(DomainError::Validation(
                "La naturaleza debe ser ENTRADA, SALIDA o MIXTO".into(),
            ));
        }
        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de movimiento con id {id} no encontrado")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "tipo de movimiento")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Tipo de movimiento con id {id} no encontrado")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<TipoMovimiento, DomainError> {
        validar_id(id, "tipo de movimiento")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de movimiento con id {id} no encontrado")))
    }
}
