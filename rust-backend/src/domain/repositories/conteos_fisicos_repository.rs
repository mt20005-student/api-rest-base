use async_trait::async_trait;

use crate::domain::{
    entities::conteos_fisicos::{ConteoFisico, ConteoFisicoConDetalles, NuevoConteoFisico},
    errors::DomainError,
};

#[async_trait]
pub trait ConteoFisicoRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<ConteoFisico>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<ConteoFisicoConDetalles>, DomainError>;
    async fn create(&self, data: NuevoConteoFisico) -> Result<ConteoFisicoConDetalles, DomainError>;
    async fn aplicar_ajustes(&self, id_conteo: i64) -> Result<ConteoFisicoConDetalles, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
}
