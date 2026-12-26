use std::sync::Arc;
use rust_decimal::Decimal;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, validar_id},
    domain::{
        entities::articulos::{
            ActualizarArticulo, Articulo, NuevoArticulo, VistaResumenExistencias,
        },
        errors::DomainError,
        repositories::articulos_repository::ArticuloRepository,
    },
};

pub struct ArticuloUseCase {
    repository: Arc<dyn ArticuloRepository>,
}

impl ArticuloUseCase {
    pub fn new(repository: Arc<dyn ArticuloRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<Articulo>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<Articulo, DomainError> {
        validar_id(id, "artículo")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Artículo con id {id} no encontrado")))
    }

    pub async fn get_resumen_existencias(&self) -> Result<Vec<VistaResumenExistencias>, DomainError> {
        self.repository.get_resumen_existencias().await
    }

    pub async fn get_alertas_stock_bajo(&self) -> Result<Vec<VistaResumenExistencias>, DomainError> {
        self.repository.get_alertas_stock_bajo().await
    }

    pub async fn create(&self, mut data: NuevoArticulo) -> Result<Articulo, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 180)?;
        validar_id(data.categoria_articulo_id, "categoría de artículo")?;
        validar_id(data.unidad_medida_id, "unidad de medida")?;
        Self::validar_montos(data.costo_unitario, data.precio_venta, data.stock_minimo)?;
        if data.inventario_inicial.is_sign_negative() {
            return Err(DomainError::Validation(
                "El inventario inicial no puede ser negativo".into(),
            ));
        }
        self.repository.create(data).await
    }

    pub async fn update(&self, id: i64, mut data: ActualizarArticulo) -> Result<Articulo, DomainError> {
        validar_id(id, "artículo")?;
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 180)?;
        if let Some(cat_id) = data.categoria_articulo_id {
            validar_id(cat_id, "categoría de artículo")?;
        }
        if let Some(um_id) = data.unidad_medida_id {
            validar_id(um_id, "unidad de medida")?;
        }
        Self::validar_montos(
            data.costo_unitario.unwrap_or(Decimal::ZERO),
            data.precio_venta.unwrap_or(Decimal::ZERO),
            data.stock_minimo.unwrap_or(Decimal::ZERO),
        )?;

        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Artículo con id {id} no encontrado")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "artículo")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Artículo con id {id} no encontrado")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<Articulo, DomainError> {
        validar_id(id, "artículo")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Artículo con id {id} no encontrado")))
    }

    fn validar_montos(
        costo_unitario: Decimal,
        precio_venta: Decimal,
        stock_minimo: Decimal,
    ) -> Result<(), DomainError> {
        if costo_unitario.is_sign_negative() || costo_unitario.normalize().scale() > 2 {
            return Err(DomainError::Validation(
                "El costo unitario debe ser >= 0 y tener hasta 2 decimales".into(),
            ));
        }
        if precio_venta.is_sign_negative() || precio_venta.normalize().scale() > 2 {
            return Err(DomainError::Validation(
                "El precio de venta debe ser >= 0 y tener hasta 2 decimales".into(),
            ));
        }
        if stock_minimo.is_sign_negative() || stock_minimo.normalize().scale() > 3 {
            return Err(DomainError::Validation(
                "El stock mínimo debe ser >= 0 y tener hasta 3 decimales".into(),
            ));
        }
        Ok(())
    }
}
