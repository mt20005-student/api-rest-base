use axum::extract::FromRef;
use std::sync::Arc;

use crate::application::use_cases::{
    accion_auditoria_use_case::AccionAuditoriaUseCase, articulo_use_case::ArticuloUseCase,
    auth_use_case::AuthUseCase, bitacora_auditoria_use_case::BitacoraAuditoriaUseCase,
    categoria_articulo_use_case::CategoriaArticuloUseCase, compra_use_case::CompraUseCase,
    conteo_fisico_use_case::ConteoFisicoUseCase, estado_servicio_use_case::EstadoServicioUseCase,
    movimiento_inventario_use_case::MovimientoInventarioUseCase, paquete_use_case::PaqueteUseCase,
    proveedor_use_case::ProveedorUseCase, servicio_funerario_use_case::ServicioFunerarioUseCase,
    tipo_documento_use_case::TipoDocumentoUseCase, tipo_movimiento_use_case::TipoMovimientoUseCase,
    tipos_proveedor_use_case::TipoProveedorCase, unidad_medida_use_case::UnidadMedidaUseCase,
    user_use_case::UserUseCase, venta_use_case::VentaUseCase,
};

#[derive(Clone, FromRef)]
pub struct AppState {
    pub auth_use_case: Arc<AuthUseCase>,
    pub user_use_case: Arc<UserUseCase>,
    pub tipo_proveedor_use_case: Arc<TipoProveedorCase>,
    pub categoria_articulo_use_case: Arc<CategoriaArticuloUseCase>,
    pub unidad_medida_use_case: Arc<UnidadMedidaUseCase>,
    pub tipo_documento_use_case: Arc<TipoDocumentoUseCase>,
    pub estado_servicio_use_case: Arc<EstadoServicioUseCase>,
    pub tipo_movimiento_use_case: Arc<TipoMovimientoUseCase>,
    pub accion_auditoria_use_case: Arc<AccionAuditoriaUseCase>,
    pub proveedor_use_case: Arc<ProveedorUseCase>,
    pub articulo_use_case: Arc<ArticuloUseCase>,
    pub paquete_use_case: Arc<PaqueteUseCase>,
    pub compra_use_case: Arc<CompraUseCase>,
    pub servicio_funerario_use_case: Arc<ServicioFunerarioUseCase>,
    pub venta_use_case: Arc<VentaUseCase>,
    pub conteo_fisico_use_case: Arc<ConteoFisicoUseCase>,
    pub movimiento_inventario_use_case: Arc<MovimientoInventarioUseCase>,
    pub bitacora_auditoria_use_case: Arc<BitacoraAuditoriaUseCase>,
}
