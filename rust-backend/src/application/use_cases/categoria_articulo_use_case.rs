use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, normalizar_texto_opcional, validar_id},
    domain::{
        entities::categorias_articulo::{
            ActualizarCategoriaArticulo, CategoriaArticulo, NuevaCategoriaArticulo,
        },
        errors::DomainError,
        repositories::categorias_articulo_repository::CategoriaArticuloRepository,
    },
};

pub struct CategoriaArticuloUseCase {
    repository: Arc<dyn CategoriaArticuloRepository>,
}

impl CategoriaArticuloUseCase {
    pub fn new(repository: Arc<dyn CategoriaArticuloRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<CategoriaArticulo>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<CategoriaArticulo, DomainError> {
        validar_id(id, "categoría de artículo")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Categoría con id {id} no encontrada")))
    }

    pub async fn create(&self, mut data: NuevaCategoriaArticulo) -> Result<CategoriaArticulo, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        data.descripcion = normalizar_texto_opcional(data.descripcion, 500, "La descripción")?;
        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarCategoriaArticulo,
    ) -> Result<CategoriaArticulo, DomainError> {
        validar_id(id, "categoría de artículo")?;
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        data.descripcion = normalizar_texto_opcional(data.descripcion, 500, "La descripción")?;
        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Categoría con id {id} no encontrada")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "categoría de artículo")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Categoría con id {id} no encontrada")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<CategoriaArticulo, DomainError> {
        validar_id(id, "categoría de artículo")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Categoría con id {id} no encontrada")))
    }
}
