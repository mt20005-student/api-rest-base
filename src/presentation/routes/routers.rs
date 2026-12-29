use axum::{
    Json, Router, middleware,
    routing::{delete, get, patch, post},
};
use serde_json::json;
use tower_http::{cors::CorsLayer, trace::TraceLayer};

use crate::presentation::{
    handlers::{
        accion_auditoria_handler, articulo_handler, auth_handler, bitacora_auditoria_handler,
        categoria_articulo_handler, compra_handler, conteo_fisico_handler, estado_servicio_handler,
        movimiento_inventario_handler, paquete_handler, proveedor_handler,
        servicio_funerario_handler, tipo_documento_handler, tipo_movimiento_handler,
        tipo_proveedor_handler, unidad_medida_handler, user_handler, venta_handler,
    },
    state::AppState,
};

pub fn create_router(state: AppState) -> Router {
    let user_routes = Router::new()
        .route("/", post(user_handler::create_user))
        .route("/{id}", get(user_handler::get_user));

    let tipo_proveedor_routes = Router::new()
        .route(
            "/",
            get(tipo_proveedor_handler::listar_tipo_proveedor)
                .post(tipo_proveedor_handler::crear_tipo_proveedor),
        )
        .route(
            "/{id}",
            get(tipo_proveedor_handler::obtener_tipo_proveedor)
                .patch(tipo_proveedor_handler::actualizar_tipo_proveedor)
                .delete(tipo_proveedor_handler::eliminar_tipo_proveedor),
        )
        .route(
            "/{id}/desactivar",
            patch(tipo_proveedor_handler::desactivar_tipo_proveedor),
        );

    let categoria_articulo_routes = Router::new()
        .route(
            "/",
            get(categoria_articulo_handler::listar_categorias_articulo)
                .post(categoria_articulo_handler::crear_categoria_articulo),
        )
        .route(
            "/{id}",
            get(categoria_articulo_handler::obtener_categoria_articulo)
                .patch(categoria_articulo_handler::actualizar_categoria_articulo)
                .delete(categoria_articulo_handler::eliminar_categoria_articulo),
        )
        .route(
            "/{id}/desactivar",
            patch(categoria_articulo_handler::desactivar_categoria_articulo),
        );

    let unidad_medida_routes = Router::new()
        .route(
            "/",
            get(unidad_medida_handler::listar_unidades_medida)
                .post(unidad_medida_handler::crear_unidad_medida),
        )
        .route(
            "/{id}",
            get(unidad_medida_handler::obtener_unidad_medida)
                .patch(unidad_medida_handler::actualizar_unidad_medida)
                .delete(unidad_medida_handler::eliminar_unidad_medida),
        )
        .route(
            "/{id}/desactivar",
            patch(unidad_medida_handler::desactivar_unidad_medida),
        );

    let tipo_documento_routes = Router::new()
        .route(
            "/",
            get(tipo_documento_handler::listar_tipos_documento)
                .post(tipo_documento_handler::crear_tipo_documento),
        )
        .route(
            "/{id}",
            get(tipo_documento_handler::obtener_tipo_documento)
                .patch(tipo_documento_handler::actualizar_tipo_documento)
                .delete(tipo_documento_handler::eliminar_tipo_documento),
        )
        .route(
            "/{id}/desactivar",
            patch(tipo_documento_handler::desactivar_tipo_documento),
        );

    let estado_servicio_routes = Router::new()
        .route(
            "/",
            get(estado_servicio_handler::listar_estados_servicio)
                .post(estado_servicio_handler::crear_estado_servicio),
        )
        .route(
            "/{id}",
            get(estado_servicio_handler::obtener_estado_servicio)
                .patch(estado_servicio_handler::actualizar_estado_servicio)
                .delete(estado_servicio_handler::eliminar_estado_servicio),
        )
        .route(
            "/{id}/desactivar",
            patch(estado_servicio_handler::desactivar_estado_servicio),
        );

    let tipo_movimiento_routes = Router::new()
        .route(
            "/",
            get(tipo_movimiento_handler::listar_tipos_movimiento)
                .post(tipo_movimiento_handler::crear_tipo_movimiento),
        )
        .route(
            "/{id}",
            get(tipo_movimiento_handler::obtener_tipo_movimiento)
                .patch(tipo_movimiento_handler::actualizar_tipo_movimiento)
                .delete(tipo_movimiento_handler::eliminar_tipo_movimiento),
        )
        .route(
            "/{id}/desactivar",
            patch(tipo_movimiento_handler::desactivar_tipo_movimiento),
        );

    let accion_auditoria_routes = Router::new()
        .route(
            "/",
            get(accion_auditoria_handler::listar_acciones_auditoria)
                .post(accion_auditoria_handler::crear_accion_auditoria),
        )
        .route(
            "/{id}",
            get(accion_auditoria_handler::obtener_accion_auditoria)
                .patch(accion_auditoria_handler::actualizar_accion_auditoria)
                .delete(accion_auditoria_handler::eliminar_accion_auditoria),
        )
        .route(
            "/{id}/desactivar",
            patch(accion_auditoria_handler::desactivar_accion_auditoria),
        );

    let proveedor_routes = Router::new()
        .route(
            "/",
            get(proveedor_handler::listar_proveedores).post(proveedor_handler::crear_proveedor),
        )
        .route(
            "/{id}",
            get(proveedor_handler::obtener_proveedor)
                .patch(proveedor_handler::actualizar_proveedor)
                .delete(proveedor_handler::eliminar_proveedor),
        )
        .route(
            "/{id}/desactivar",
            patch(proveedor_handler::desactivar_proveedor),
        );

    let articulo_routes = Router::new()
        .route(
            "/",
            get(articulo_handler::listar_articulos).post(articulo_handler::crear_articulo),
        )
        .route(
            "/resumen-existencias",
            get(articulo_handler::resumen_existencias),
        )
        .route(
            "/alertas-stock-bajo",
            get(articulo_handler::alertas_stock_bajo),
        )
        .route(
            "/{id}",
            get(articulo_handler::obtener_articulo)
                .patch(articulo_handler::actualizar_articulo)
                .delete(articulo_handler::eliminar_articulo),
        )
        .route(
            "/{id}/desactivar",
            patch(articulo_handler::desactivar_articulo),
        );

    let paquete_routes = Router::new()
        .route(
            "/",
            get(paquete_handler::listar_paquetes).post(paquete_handler::crear_paquete),
        )
        .route(
            "/{id}",
            get(paquete_handler::obtener_paquete)
                .patch(paquete_handler::actualizar_paquete)
                .delete(paquete_handler::eliminar_paquete),
        )
        .route(
            "/{id}/desactivar",
            patch(paquete_handler::desactivar_paquete),
        )
        .route(
            "/{id}/detalles",
            post(paquete_handler::agregar_detalle_paquete),
        )
        .route(
            "/{id}/detalles/{detalle_id}",
            delete(paquete_handler::eliminar_detalle_paquete),
        );

    let compra_routes = Router::new()
        .route(
            "/",
            get(compra_handler::listar_compras).post(compra_handler::crear_compra),
        )
        .route(
            "/{id}",
            get(compra_handler::obtener_compra)
                .patch(compra_handler::actualizar_compra)
                .delete(compra_handler::eliminar_compra),
        );

    let servicio_funerario_routes = Router::new()
        .route(
            "/",
            get(servicio_funerario_handler::listar_servicios_funerarios)
                .post(servicio_funerario_handler::crear_servicio_funerario),
        )
        .route(
            "/{id}",
            get(servicio_funerario_handler::obtener_servicio_funerario)
                .patch(servicio_funerario_handler::actualizar_servicio_funerario)
                .delete(servicio_funerario_handler::eliminar_servicio_funerario),
        )
        .route(
            "/{id}/estado",
            patch(servicio_funerario_handler::cambiar_estado_servicio),
        );

    let venta_routes = Router::new()
        .route(
            "/",
            get(venta_handler::listar_ventas).post(venta_handler::crear_venta),
        )
        .route(
            "/{id}",
            get(venta_handler::obtener_venta)
                .patch(venta_handler::actualizar_venta)
                .delete(venta_handler::eliminar_venta),
        );

    let conteo_fisico_routes = Router::new()
        .route(
            "/",
            get(conteo_fisico_handler::listar_conteos_fisicos)
                .post(conteo_fisico_handler::crear_conteo_fisico),
        )
        .route(
            "/{id}",
            get(conteo_fisico_handler::obtener_conteo_fisico)
                .delete(conteo_fisico_handler::eliminar_conteo_fisico),
        )
        .route(
            "/{id}/aplicar-ajustes",
            post(conteo_fisico_handler::aplicar_ajustes_conteo),
        );

    let movimiento_routes = Router::new()
        .route(
            "/",
            get(movimiento_inventario_handler::listar_movimientos)
                .post(movimiento_inventario_handler::crear_movimiento),
        )
        .route(
            "/{id}",
            get(movimiento_inventario_handler::obtener_movimiento),
        )
        .route(
            "/articulo/{articulo_id}",
            get(movimiento_inventario_handler::listar_kardex_articulo),
        );

    let bitacora_routes = Router::new()
        .route(
            "/",
            get(bitacora_auditoria_handler::listar_bitacora)
                .post(bitacora_auditoria_handler::registrar_bitacora),
        )
        .route("/{id}", get(bitacora_auditoria_handler::obtener_bitacora));

    let api_v1 = Router::new()
        .nest("/users", user_routes)
        .nest("/tipos_proveedor", tipo_proveedor_routes)
        .nest("/categorias_articulo", categoria_articulo_routes)
        .nest("/unidades_medida", unidad_medida_routes)
        .nest("/tipos_documento", tipo_documento_routes)
        .nest("/estados_servicio", estado_servicio_routes)
        .nest("/tipos_movimiento", tipo_movimiento_routes)
        .nest("/acciones_auditoria", accion_auditoria_routes)
        .nest("/proveedores", proveedor_routes)
        .nest("/articulos", articulo_routes)
        .nest("/paquetes", paquete_routes)
        .nest("/compras", compra_routes)
        .nest("/servicios_funerarios", servicio_funerario_routes)
        .nest("/ventas", venta_routes)
        .nest("/conteos_fisicos", conteo_fisico_routes)
        .nest("/movimientos_inventario", movimiento_routes)
        .nest("/bitacora_auditoria", bitacora_routes)
        .route("/auth/me", get(auth_handler::me));

    let protected_api_v1 = api_v1.route_layer(middleware::from_fn_with_state(
        state.clone(),
        crate::presentation::auth_middleware::require_auth,
    ));

    let api_v1 = Router::new()
        .merge(protected_api_v1)
        .route("/auth/login", post(auth_handler::login))
        .route("/auth/bootstrap", post(auth_handler::bootstrap));

    Router::new()
        .route("/health", get(|| async { Json(json!({"status": "ok"})) }))
        .nest("/api/v1", api_v1)
        .layer(TraceLayer::new_for_http())
        .layer(CorsLayer::permissive())
        .with_state(state)
}
