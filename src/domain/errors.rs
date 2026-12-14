use std::{fmt, write};


#[derive(Debug)]
pub enum DomainError {
    NotFound(String),
    Validation(String),
    Conflict(String),
    DatabaseError(String),
}

impl fmt::Display for DomainError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            DomainError::NotFound(msg) => write!(f, "{msg}"),
            DomainError::Validation(msg) => write!(f, "{msg}"),
            DomainError::Conflict(msg) => write!(f, "{msg}"),
            DomainError::DatabaseError(msg) => write!(f, "{msg}"),
        }
    }
}

impl std::error::Error for DomainError {}