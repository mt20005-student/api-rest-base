use async_trait::async_trait;

use crate::domain::{
    entities::categorias_articulo::{
        ActualizarCategoriaArticulo, CategoriaArticulo, NuevaCategoriaArticulo,
    },
    errors::DomainError,
};

#[async_trait]
pub trait CategoriaArticuloRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<CategoriaArticulo>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<CategoriaArticulo>, DomainError>;
    async fn create(&self, data: NuevaCategoriaArticulo) -> Result<CategoriaArticulo, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarCategoriaArticulo,
    ) -> Result<Option<CategoriaArticulo>, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id: i64) -> Result<Option<CategoriaArticulo>, DomainError>;
}
