use std::sync::Arc;
use rust_decimal::Decimal;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, normalizar_texto_opcional, validar_id},
    domain::{
        entities::paquetes::{
            ActualizarPaquete, DetallePaquete, NuevoDetallePaquete, NuevoPaquete, Paquete,
            PaqueteConDetalles,
        },
        errors::DomainError,
        repositories::paquetes_repository::PaqueteRepository,
    },
};

pub struct PaqueteUseCase {
    repository: Arc<dyn PaqueteRepository>,
}

impl PaqueteUseCase {
    pub fn new(repository: Arc<dyn PaqueteRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<Paquete>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<PaqueteConDetalles, DomainError> {
        validar_id(id, "paquete")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Paquete con id {id} no encontrado")))
    }

    pub async fn create(&self, mut data: NuevoPaquete) -> Result<PaqueteConDetalles, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 150)?;
        data.descripcion = normalizar_texto_opcional(data.descripcion, 500, "La descripción")?;
        if data.precio_total.is_sign_negative() || data.precio_total.normalize().scale() > 2 {
            return Err(DomainError::Validation(
                "El precio total debe ser >= 0 y tener hasta 2 decimales".into(),
            ));
        }
        for item in &data.detalles {
            validar_id(item.articulo_id, "artículo")?;
            if item.cantidad <= Decimal::ZERO {
                return Err(DomainError::Validation(
                    "La cantidad de cada artículo en el paquete debe ser mayor a 0".into(),
                ));
            }
        }
        self.repository.create(data).await
    }

    pub async fn update(&self, id: i64, mut data: ActualizarPaquete) -> Result<Paquete, DomainError> {
        validar_id(id, "paquete")?;
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 150)?;
        data.descripcion = normalizar_texto_opcional(data.descripcion, 500, "La descripción")?;
        if let Some(precio) = data.precio_total {
            if precio.is_sign_negative() || precio.normalize().scale() > 2 {
                return Err(DomainError::Validation(
                    "El precio total debe ser >= 0 y tener hasta 2 decimales".into(),
                ));
            }
        }
        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Paquete con id {id} no encontrado")))
    }

    pub async fn add_detalle(
        &self,
        paquete_id: i64,
        detalle: NuevoDetallePaquete,
    ) -> Result<DetallePaquete, DomainError> {
        validar_id(paquete_id, "paquete")?;
        validar_id(detalle.articulo_id, "artículo")?;
        if detalle.cantidad <= Decimal::ZERO {
            return Err(DomainError::Validation(
                "La cantidad del artículo debe ser mayor a 0".into(),
            ));
        }
        self.repository.add_detalle(paquete_id, detalle).await
    }

    pub async fn remove_detalle(&self, paquete_id: i64, detalle_id: i64) -> Result<(), DomainError> {
        validar_id(paquete_id, "paquete")?;
        validar_id(detalle_id, "detalle de paquete")?;
        if !self.repository.remove_detalle(paquete_id, detalle_id).await? {
            return Err(DomainError::NotFound(format!(
                "Detalle {detalle_id} del paquete {paquete_id} no encontrado"
            )));
        }
        Ok(())
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "paquete")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Paquete con id {id} no encontrado")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<Paquete, DomainError> {
        validar_id(id, "paquete")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Paquete con id {id} no encontrado")))
    }
}
