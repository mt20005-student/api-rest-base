use std::sync::Arc;
use chrono::Utc;
use rust_decimal::Decimal;

use crate::{
    application::use_cases::{normalizar_texto_opcional, validar_id},
    domain::{
        entities::ventas::{ActualizarVenta, NuevaVenta, Venta, VentaConDetalles},
        errors::DomainError,
        repositories::ventas_repository::VentaRepository,
    },
};

pub struct VentaUseCase {
    repository: Arc<dyn VentaRepository>,
}

impl VentaUseCase {
    pub fn new(repository: Arc<dyn VentaRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<Venta>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id_venta: i64) -> Result<VentaConDetalles, DomainError> {
        validar_id(id_venta, "venta")?;
        self.repository
            .get_by_id(id_venta)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Venta con id {id_venta} no encontrada")))
    }

    pub async fn create(&self, mut data: NuevaVenta) -> Result<VentaConDetalles, DomainError> {
        validar_id(data.tipo_documento_id, "tipo de documento")?;
        if let Some(servicio_id) = data.servicio_id {
            validar_id(servicio_id, "servicio funerario")?;
        }

        data.numero_documento = data.numero_documento.trim().to_string();
        if data.numero_documento.is_empty() || data.numero_documento.chars().count() > 60 {
            return Err(DomainError::Validation(
                "El número de documento es obligatorio y no puede superar los 60 caracteres".into(),
            ));
        }

        if data.fecha_venta > Utc::now().date_naive() {
            return Err(DomainError::Validation(
                "La fecha de venta no puede ser futura".into(),
            ));
        }

        data.cliente_nombre = normalizar_texto_opcional(data.cliente_nombre, 180, "El nombre del cliente")?;
        data.observaciones = normalizar_texto_opcional(data.observaciones, 1000, "Las observaciones")?;

        if data.detalles.is_empty() {
            return Err(DomainError::Validation(
                "La venta debe incluir al menos un artículo en el detalle".into(),
            ));
        }

        let mut total_calculado = Decimal::ZERO;
        for item in &data.detalles {
            validar_id(item.articulo_id, "artículo")?;
            validar_id(item.unidad_medida_id, "unidad de medida")?;
            if item.cantidad <= Decimal::ZERO || item.cantidad.normalize().scale() > 3 {
                return Err(DomainError::Validation(
                    "La cantidad de cada ítem debe ser > 0 y tener hasta 3 decimales".into(),
                ));
            }
            if item.precio_unitario.is_sign_negative() || item.precio_unitario.normalize().scale() > 2 {
                return Err(DomainError::Validation(
                    "El precio unitario debe ser >= 0 y tener hasta 2 decimales".into(),
                ));
            }
            total_calculado += (item.cantidad * item.precio_unitario).round_dp(2);
        }

        self.repository.create(data, total_calculado).await
    }

    pub async fn update(&self, id_venta: i64, mut data: ActualizarVenta) -> Result<Venta, DomainError> {
        validar_id(id_venta, "venta")?;
        data.numero_documento = data.numero_documento.trim().to_string();
        if data.numero_documento.is_empty() || data.numero_documento.chars().count() > 60 {
            return Err(DomainError::Validation(
                "El número de documento es obligatorio y no puede superar los 60 caracteres".into(),
            ));
        }
        if let Some(tipo_id) = data.tipo_documento_id {
            validar_id(tipo_id, "tipo de documento")?;
        }
        if let Some(servicio_id) = data.servicio_id {
            validar_id(servicio_id, "servicio funerario")?;
        }
        data.cliente_nombre = normalizar_texto_opcional(data.cliente_nombre, 180, "El nombre del cliente")?;
        data.observaciones = normalizar_texto_opcional(data.observaciones, 1000, "Las observaciones")?;

        self.repository
            .update(id_venta, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Venta con id {id_venta} no encontrada")))
    }

    pub async fn delete(&self, id_venta: i64) -> Result<(), DomainError> {
        validar_id(id_venta, "venta")?;
        if !self.repository.delete(id_venta).await? {
            return Err(DomainError::NotFound(format!("Venta con id {id_venta} no encontrada")));
        }
        Ok(())
    }
}
