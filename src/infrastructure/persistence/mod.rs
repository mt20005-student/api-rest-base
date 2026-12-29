pub mod accion_auditoria_crud;
pub mod articulo_crud;
pub mod auth_repository_pg;
pub mod bitacora_auditoria_crud;
pub mod categoria_articulo_crud;
pub mod compra_crud;
pub mod conteo_fisico_crud;
pub mod estado_servicio_crud;
pub mod in_memory_user_repo;
pub mod movimiento_inventario_crud;
pub mod paquete_crud;
pub mod proveedor_crud;
pub mod servicio_funerario_crud;
pub mod tipo_documento_crud;
pub mod tipo_movimiento_crud;
pub mod tipo_proveedor_crud;
pub mod unidad_medida_crud;
pub mod venta_crud;

use crate::domain::errors::DomainError;

pub fn map_sqlx_error(err: sqlx::Error, contexto: &str) -> DomainError {
    if let sqlx::Error::Database(db_err) = &err {
        match db_err.code().as_deref() {
            Some("23505") => {
                return DomainError::Conflicto(format!(
                    "Conflicto de unicidad en {contexto}: registro duplicado"
                ));
            }
            Some("23503") => {
                return DomainError::Validation(format!(
                    "Referencia inválida o en uso en {contexto}"
                ));
            }
            Some("23514") => {
                return DomainError::Validation(format!(
                    "Los datos no cumplen las restricciones de {contexto}"
                ));
            }
            _ => {}
        }
    }

    tracing::error!("Error de PostgreSQL en {contexto}: {:?}", err);
    DomainError::DatabaseError("Error interno al consultar la base de datos".to_string())
}
