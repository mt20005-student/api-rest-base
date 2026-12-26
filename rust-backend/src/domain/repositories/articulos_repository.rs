use async_trait::async_trait;

use crate::domain::{
    entities::articulos::{
        ActualizarArticulo, Articulo, NuevoArticulo, VistaResumenExistencias,
    },
    errors::DomainError,
};

#[async_trait]
pub trait ArticuloRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<Articulo>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<Articulo>, DomainError>;
    async fn get_resumen_existencias(&self) -> Result<Vec<VistaResumenExistencias>, DomainError>;
    async fn get_alertas_stock_bajo(&self) -> Result<Vec<VistaResumenExistencias>, DomainError>;
    async fn create(&self, data: NuevoArticulo) -> Result<Articulo, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarArticulo,
    ) -> Result<Option<Articulo>, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id: i64) -> Result<Option<Articulo>, DomainError>;
}
