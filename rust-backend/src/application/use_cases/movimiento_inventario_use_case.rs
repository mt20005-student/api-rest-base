use std::sync::Arc;
use rust_decimal::Decimal;

use crate::{
    application::use_cases::{normalizar_texto_opcional, validar_id},
    domain::{
        entities::movimientos_inventario::{MovimientoInventario, NuevoMovimientoInventario},
        errors::DomainError,
        repositories::movimientos_inventario_repository::MovimientoInventarioRepository,
    },
};

pub struct MovimientoInventarioUseCase {
    repository: Arc<dyn MovimientoInventarioRepository>,
}

impl MovimientoInventarioUseCase {
    pub fn new(repository: Arc<dyn MovimientoInventarioRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<MovimientoInventario>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_articulo(
        &self,
        articulo_id: i64,
    ) -> Result<Vec<MovimientoInventario>, DomainError> {
        validar_id(articulo_id, "artículo")?;
        self.repository.get_by_articulo(articulo_id).await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<MovimientoInventario, DomainError> {
        validar_id(id, "movimiento de inventario")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Movimiento con id {id} no encontrado")))
    }

    pub async fn create(
        &self,
        mut data: NuevoMovimientoInventario,
    ) -> Result<MovimientoInventario, DomainError> {
        validar_id(data.articulo_id, "artículo")?;
        validar_id(data.tipo_movimiento_id, "tipo de movimiento")?;

        if data.cantidad_entrada.is_sign_negative() || data.cantidad_salida.is_sign_negative() {
            return Err(DomainError::Validation(
                "Las cantidades de entrada y salida no pueden ser negativas".into(),
            ));
        }
        if data.cantidad_entrada > Decimal::ZERO && data.cantidad_salida > Decimal::ZERO {
            return Err(DomainError::Validation(
                "No se puede registrar entrada y salida positiva en la misma línea".into(),
            ));
        }
        if data.cantidad_entrada == Decimal::ZERO && data.cantidad_salida == Decimal::ZERO {
            return Err(DomainError::Validation(
                "Debe indicar una cantidad de entrada o salida mayor a 0".into(),
            ));
        }
        if data.costo_unitario.is_sign_negative() || data.costo_unitario.normalize().scale() > 2 {
            return Err(DomainError::Validation(
                "El costo unitario debe ser >= 0 y tener hasta 2 decimales".into(),
            ));
        }
        data.referencia_tabla =
            normalizar_texto_opcional(data.referencia_tabla, 50, "La tabla de referencia")?;
        data.notas = normalizar_texto_opcional(data.notas, 500, "Las notas")?;

        self.repository.create(data).await
    }
}
