use  thiserror::Error;

#[derive(Debug, Error)]
pub enum DomainError {

    #[error("Recurso no encontrado: {0}")]
    NotFound(String),
    
    #[error("Error de validacion: {0}")]
    Validation(String),
    
    #[error("Conflicto: {0}")]
    Conflicto(String),
    
    #[error("Error Interno: {0}")]
    Internal(String),
    
    
}