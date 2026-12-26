use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, normalizar_texto_opcional, validar_id},
    domain::{
        entities::servicios_funerarios::{
            ActualizarServicioFunerario, CambiarEstadoServicio, NuevoServicioFunerario,
            ServicioFunerario,
        },
        errors::DomainError,
        repositories::servicios_funerarios_repository::ServicioFunerarioRepository,
    },
};

pub struct ServicioFunerarioUseCase {
    repository: Arc<dyn ServicioFunerarioRepository>,
}

impl ServicioFunerarioUseCase {
    pub fn new(repository: Arc<dyn ServicioFunerarioRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<ServicioFunerario>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<ServicioFunerario, DomainError> {
        validar_id(id, "servicio funerario")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Servicio funerario con id {id} no encontrado")))
    }

    pub async fn create(
        &self,
        mut data: NuevoServicioFunerario,
    ) -> Result<ServicioFunerario, DomainError> {
        data.codigo_servicio = normalizar_codigo(&data.codigo_servicio, 40)?;
        data.nombre_fallecido = normalizar_nombre(&data.nombre_fallecido, 2, 180)?;
        data.nombre_responsable = normalizar_nombre(&data.nombre_responsable, 2, 180)?;
        validar_id(data.estado_servicio_id, "estado de servicio")?;
        data.telefono_contacto = normalizar_texto_opcional(data.telefono_contacto, 40, "El teléfono")?;
        data.lugar_velacion = normalizar_texto_opcional(data.lugar_velacion, 200, "El lugar de velación")?;
        data.destino_final = normalizar_texto_opcional(data.destino_final, 200, "El destino final")?;
        data.observaciones = normalizar_texto_opcional(data.observaciones, 1000, "Las observaciones")?;

        if let (Some(f_fall), Some(f_vel)) = (data.fecha_fallecimiento, data.fecha_velacion) {
            if f_vel < f_fall {
                return Err(DomainError::Validation(
                    "La fecha de velación no puede ser anterior a la fecha de fallecimiento".into(),
                ));
            }
        }

        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarServicioFunerario,
    ) -> Result<ServicioFunerario, DomainError> {
        validar_id(id, "servicio funerario")?;
        data.codigo_servicio = normalizar_codigo(&data.codigo_servicio, 40)?;
        data.nombre_fallecido = normalizar_nombre(&data.nombre_fallecido, 2, 180)?;
        data.nombre_responsable = normalizar_nombre(&data.nombre_responsable, 2, 180)?;
        if let Some(estado_id) = data.estado_servicio_id {
            validar_id(estado_id, "estado de servicio")?;
        }
        data.telefono_contacto = normalizar_texto_opcional(data.telefono_contacto, 40, "El teléfono")?;
        data.lugar_velacion = normalizar_texto_opcional(data.lugar_velacion, 200, "El lugar de velación")?;
        data.destino_final = normalizar_texto_opcional(data.destino_final, 200, "El destino final")?;
        data.observaciones = normalizar_texto_opcional(data.observaciones, 1000, "Las observaciones")?;

        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Servicio funerario con id {id} no encontrado")))
    }

    pub async fn cambiar_estado(
        &self,
        id: i64,
        mut data: CambiarEstadoServicio,
    ) -> Result<ServicioFunerario, DomainError> {
        validar_id(id, "servicio funerario")?;
        validar_id(data.estado_servicio_id, "estado de servicio")?;
        data.observaciones = normalizar_texto_opcional(data.observaciones, 1000, "Las observaciones")?;

        self.repository
            .cambiar_estado(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Servicio funerario con id {id} no encontrado")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "servicio funerario")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Servicio funerario con id {id} no encontrado")));
        }
        Ok(())
    }
}
