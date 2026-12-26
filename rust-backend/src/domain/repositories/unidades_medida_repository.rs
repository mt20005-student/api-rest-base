use async_trait::async_trait;

use crate::domain::{
    entities::unidades_medida::{ActualizarUnidadMedida, NuevaUnidadMedida, UnidadMedida},
    errors::DomainError,
};

#[async_trait]
pub trait UnidadMedidaRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<UnidadMedida>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<UnidadMedida>, DomainError>;
    async fn create(&self, data: NuevaUnidadMedida) -> Result<UnidadMedida, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarUnidadMedida,
    ) -> Result<Option<UnidadMedida>, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id: i64) -> Result<Option<UnidadMedida>, DomainError>;
}
