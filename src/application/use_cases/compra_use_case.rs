use std::sync::Arc;
use chrono::Utc;
use rust_decimal::Decimal;

const MAX_TOTAL_COMPRA: Decimal = Decimal::from_parts(0x8D27_3FFF, 0x0000_00E8, 0, false, 2);
const TIPOS_PROVEEDOR_VALIDOS: [&str; 2] = ["LOCAL", "EXTRANJERO"];

use crate::domain::{
    entities::compras::{ActualizarCompra, Compras, NuevaCompra},
    errors::DomainError,
    repositories::compras_repository::CompraRepository
};


pub struct CompraUseCase {
    repository: Arc<dyn CompraRepository>
}

impl CompraUseCase {

    pub fn new(repository: Arc<dyn CompraRepository>) -> Self{
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<Compras>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id_compra: i64) -> Result<Compras, DomainError>{
        self.repository
            .get_by_id(id_compra)
            .await?
            .ok_or_else(|| {
                DomainError::NotFound(format!("Compra con id {id_compra} no encontrado"))
            })
    }

    pub async fn create(&self, mut data: NuevaCompra) -> Result<NuevaCompra, DomainError>{

        //normalización
        data.numero_ccf = data.numero_ccf.trim().to_string();
        data.fecha_compra = data.fecha_compra.to_utc();
        data.tipo_proveedor = data.tipo_proveedor.trim().to_uppercase();
        data.observaciones = data
            .observaciones
            .map(|obs| obs.trim().to_string())
            .filter(|obs| !obs.is_empty());
        data.creado_en = Utc::now();


        //validar  información
        if data.numero_ccf.is_empty() {
            return Err(DomainError::Validation("El número de CCF es obligatorio".into()));
        }

        if data.numero_ccf.chars().count() > 60 {
            return Err(DomainError::Validation
                ("El numero de CCF no puede superar los 60 caracteres".into())
            );
        }

        //validar fecha compra
        let hoy = Utc::now().date_naive();
        let fecha_compra = data.fecha_compra.date_naive();

        if fecha_compra > hoy {
            return Err(DomainError::Validation(
                "La fecha de compra no puede ser futura".into()
            ));
        }

        //validad id 
        if data.proveedor_id <= 0 {
            return Err(DomainError::Validation("El ID del proveedor debe ser un número positivo".into()));
        }

        //validar tipo_proveedor (VARCHAR(30) NOT NULL DEFAULT 'LOCAL')
        if data.tipo_proveedor.is_empty() {
            data.tipo_proveedor = "LOCAL".to_string();
        }else if data.tipo_proveedor.chars().count() > 30{
            return Err(DomainError::Validation(
                "El tipo proveedor no puede superar los 30 caracteres".into()
            ));
        }else if !TIPOS_PROVEEDOR_VALIDOS.contains(&&data.tipo_proveedor.as_str()) {
            return Err(DomainError::Validation(
                "El tipo de proveedor debe ser LOCAL o Extranjero".into()
            ));            
        }

        //validar total_compra (NUMERIC(12, 2) CHECK (total_compra >= 0))
        if data.total_compra.is_sign_negative()  {
            return Err(DomainError::Validation(
                "El total de la compra no puede ser negativo".into()
            ));
        }

        if data.total_compra.normalize().scale() > 2 {
            return Err(DomainError::Validation(
                "El total de la compra solo puede tener hasta 2 decimales".into()
            ));
        }

        let max_local = Decimal::new(999_999_999_999_, 2);
        if data.total_compra > max_local {
            return Err(DomainError::Validation(
                "El total de l compra excede el limite permitido".into()
            ));
        }

        //inserción en base de datos 
        self.repository.create(data).await
    }

    pub async fn update(
       &self,
       id_compra: i64,
       data: ActualizarCompra, 
    ) -> Result<ActualizarCompra, DomainError>{
        
        //validar  información
        if data.numero_ccf.is_empty() {
            return Err(DomainError::Validation("El número de CCF es obligatorio".into()));
        }

        if data.numero_ccf.chars().count() > 60 {
            return Err(DomainError::Validation
                ("El numero de CCF no puede superar los 60 caracteres".into())
            );
        }

        self.repository
            .update(id_compra, data)
            .await?
            .ok_or_else(|| {
                DomainError::NotFound(format!("Compra con  id {id_compra} no encontrado"))
            })

    }

    pub async fn delete(&self, id_compra: i64) -> Result<(), DomainError>{
        let eliminado = self.repository.delete(id_compra).await?;
        if !eliminado {
            return Err(DomainError::NotFound(format!(
                "Compra con id {id_compra} no encontrado"
            )));
        }
        Ok(())
    }

   
}
    
