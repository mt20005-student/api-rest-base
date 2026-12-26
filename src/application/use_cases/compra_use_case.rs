use std::sync::Arc;
use chrono::Utc;
use rust_decimal::Decimal;

use crate::{
    application::use_cases::{normalizar_texto_opcional, validar_id},
    domain::{
        entities::compras::{ActualizarCompra, Compra, CompraConDetalles, NuevaCompra},
        errors::DomainError,
        repositories::compras_repository::CompraRepository,
    },
};

pub struct CompraUseCase {
    repository: Arc<dyn CompraRepository>,
}

impl CompraUseCase {
    pub fn new(repository: Arc<dyn CompraRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<Compra>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id_compra: i64) -> Result<CompraConDetalles, DomainError> {
        validar_id(id_compra, "compra")?;
        self.repository
            .get_by_id(id_compra)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Compra con id {id_compra} no encontrada")))
    }

    pub async fn create(&self, mut data: NuevaCompra) -> Result<CompraConDetalles, DomainError> {
        validar_id(data.tipo_documento_id, "tipo de documento")?;
        validar_id(data.proveedor_id, "proveedor")?;

        data.numero_documento = data.numero_documento.trim().to_string();
        if data.numero_documento.is_empty() {
            return Err(DomainError::Validation(
                "El número de documento es obligatorio".into(),
            ));
        }
        if data.numero_documento.chars().count() > 60 {
            return Err(DomainError::Validation(
                "El número de documento no puede superar los 60 caracteres".into(),
            ));
        }

        let hoy = Utc::now().date_naive();
        if data.fecha_compra > hoy {
            return Err(DomainError::Validation(
                "La fecha de compra no puede ser futura".into(),
            ));
        }

        data.observaciones = normalizar_texto_opcional(data.observaciones, 1000, "Las observaciones")?;

        let mut total_calculado = Decimal::ZERO;
        if data.detalles.is_empty() {
            let total = data.total_compra.unwrap_or(Decimal::ZERO);
            if total.is_sign_negative() || total.normalize().scale() > 2 {
                return Err(DomainError::Validation(
                    "El total de la compra debe ser >= 0 y tener hasta 2 decimales".into(),
                ));
            }
            total_calculado = total;
        } else {
            for item in &mut data.detalles {
                validar_id(item.articulo_id, "artículo")?;
                validar_id(item.unidad_medida_id, "unidad de medida")?;
                if item.cantidad <= Decimal::ZERO || item.cantidad.normalize().scale() > 3 {
                    return Err(DomainError::Validation(
                        "La cantidad de cada ítem debe ser > 0 y tener hasta 3 decimales".into(),
                    ));
                }
                if item.costo_unitario.is_sign_negative()
                    || item.costo_unitario.normalize().scale() > 2
                {
                    return Err(DomainError::Validation(
                        "El costo unitario debe ser >= 0 y tener hasta 2 decimales".into(),
                    ));
                }
                item.notas = normalizar_texto_opcional(item.notas.take(), 500, "Las notas")?;
                total_calculado += (item.cantidad * item.costo_unitario).round_dp(2);
            }
        }

        let max_total = Decimal::new(999_999_999_999, 2);
        if total_calculado > max_total {
            return Err(DomainError::Validation(
                "El total de la compra excede el límite permitido".into(),
            ));
        }

        self.repository.create(data, total_calculado).await
    }

    pub async fn update(
        &self,
        id_compra: i64,
        mut data: ActualizarCompra,
    ) -> Result<Compra, DomainError> {
        validar_id(id_compra, "compra")?;
        data.numero_documento = data.numero_documento.trim().to_string();
        if data.numero_documento.is_empty() || data.numero_documento.chars().count() > 60 {
            return Err(DomainError::Validation(
                "El número de documento es obligatorio y no puede superar los 60 caracteres".into(),
            ));
        }
        if let Some(tipo_id) = data.tipo_documento_id {
            validar_id(tipo_id, "tipo de documento")?;
        }
        if let Some(prov_id) = data.proveedor_id {
            validar_id(prov_id, "proveedor")?;
        }
        if let Some(fecha) = data.fecha_compra {
            if fecha > Utc::now().date_naive() {
                return Err(DomainError::Validation(
                    "La fecha de compra no puede ser futura".into(),
                ));
            }
        }
        if let Some(total) = data.total_compra {
            if total.is_sign_negative() || total.normalize().scale() > 2 {
                return Err(DomainError::Validation(
                    "El total de compra debe ser >= 0 y tener hasta 2 decimales".into(),
                ));
            }
        }
        data.observaciones = normalizar_texto_opcional(data.observaciones, 1000, "Las observaciones")?;

        self.repository
            .update(id_compra, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Compra con id {id_compra} no encontrada")))
    }

    pub async fn delete(&self, id_compra: i64) -> Result<(), DomainError> {
        validar_id(id_compra, "compra")?;
        if !self.repository.delete(id_compra).await? {
            return Err(DomainError::NotFound(format!("Compra con id {id_compra} no encontrada")));
        }
        Ok(())
    }
}
