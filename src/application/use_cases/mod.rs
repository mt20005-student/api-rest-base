pub mod accion_auditoria_use_case;
pub mod articulo_use_case;
pub mod auth_use_case;
pub mod bitacora_auditoria_use_case;
pub mod categoria_articulo_use_case;
pub mod compra_use_case;
pub mod conteo_fisico_use_case;
pub mod estado_servicio_use_case;
pub mod movimiento_inventario_use_case;
pub mod paquete_use_case;
pub mod proveedor_use_case;
pub mod servicio_funerario_use_case;
pub mod tipo_documento_use_case;
pub mod tipo_movimiento_use_case;
pub mod tipos_proveedor_use_case;
pub mod unidad_medida_use_case;
pub mod user_use_case;
pub mod venta_use_case;

use crate::domain::errors::DomainError;

pub fn validar_id(id: i64, entidad: &str) -> Result<(), DomainError> {
    if id <= 0 {
        return Err(DomainError::Validation(format!(
            "El ID de {entidad} debe ser mayor a 0"
        )));
    }
    Ok(())
}

pub fn normalizar_codigo(codigo: &str, max_len: usize) -> Result<String, DomainError> {
    let codigo = codigo.trim().to_uppercase();
    if codigo.is_empty() {
        return Err(DomainError::Validation("El código es obligatorio".into()));
    }
    if codigo.chars().count() > max_len {
        return Err(DomainError::Validation(format!(
            "El código no puede superar los {max_len} caracteres"
        )));
    }
    if !codigo
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    {
        return Err(DomainError::Validation(
            "El código solo puede contener letras sin tilde, números, guiones (-) y guiones bajos (_)"
                .into(),
        ));
    }
    Ok(codigo)
}

pub fn normalizar_nombre(
    nombre: &str,
    min_len: usize,
    max_len: usize,
) -> Result<String, DomainError> {
    let nombre = nombre.split_whitespace().collect::<Vec<_>>().join(" ");
    if nombre.is_empty() {
        return Err(DomainError::Validation("El nombre es obligatorio".into()));
    }
    if nombre.chars().count() < min_len {
        return Err(DomainError::Validation(format!(
            "El nombre debe tener al menos {min_len} caracteres"
        )));
    }
    if nombre.chars().count() > max_len {
        return Err(DomainError::Validation(format!(
            "El nombre no puede superar los {max_len} caracteres"
        )));
    }
    Ok(nombre)
}

pub fn normalizar_texto_opcional(
    texto: Option<String>,
    max_len: usize,
    campo: &str,
) -> Result<Option<String>, DomainError> {
    let texto = texto
        .map(|t| t.trim().to_string())
        .filter(|t| !t.is_empty());
    if let Some(ref val) = texto {
        if val.chars().count() > max_len {
            return Err(DomainError::Validation(format!(
                "{campo} no puede superar los {max_len} caracteres"
            )));
        }
    }
    Ok(texto)
}
