import { almacenApi } from '../../../shared/api/nutrinorApi'
import type { FilaImportada, ResultadoImportacion } from '../../../shared/components/BotonImportarExcel'
import type { RespuestaPaginada, FiltroPaginado } from '../../../shared/types/pagination'

// ── Catálogos ────────────────────────────────────────────────────────────────

export interface TipoOperacionDTO {
  id: number
  nombre: string
  tipoMovimiento: 'E' | 'S' | 'T'
}

export interface MotivoMovimientoDTO {
  id: number
  nombre: string
  idTipoOperacion: number
  activo: boolean
}

// ── Movimientos de Inventario ────────────────────────────────────────────────

export interface MovimientoListadoDTO {
  id: number
  idTipoOperacion: number
  idMotivoMovimiento: number | null
  idAlmacenOrigen: number | null
  idAlmacenDestino: number | null
  fecha: string
  numeroDocumento: string | null
  estado: string
  origen: string | null
  fechaRegistro: string
}

export interface DetalleMovimientoDTO {
  id: number
  numeroItem: number
  idProducto: number
  idUnidadMedida: number
  cantidad: number
  cantidadBase: number
  costoUnitario: number
  idProductoLote: number | null
}

export interface MovimientoDetalleDTO {
  id: number
  idTipoOperacion: number
  idMotivoMovimiento: number | null
  idAlmacenOrigen: number | null
  idAlmacenDestino: number | null
  fecha: string
  numeroDocumento: string | null
  observacion: string | null
  estado: string
  idOrigen: number | null
  origen: string | null
  idUsuario: number | null
  fechaRegistro: string
  detalles: DetalleMovimientoDTO[]
}

export interface RegistrarDetalleMovimientoDTO {
  numeroItem: number
  idProducto: number
  idUnidadMedida: number
  cantidad: number
  cantidadBase: number
  costoUnitario: number
  idProductoLote?: number | null
}

export interface RegistrarMovimientoDTO {
  idTipoOperacion: number
  idMotivoMovimiento?: number | null
  idAlmacenOrigen?: number | null
  idAlmacenDestino?: number | null
  fecha: string
  numeroDocumento?: string | null
  observacion?: string | null
  idOrigen?: number | null
  origen?: string | null
  idUsuario?: number | null
  detalles: RegistrarDetalleMovimientoDTO[]
}

// ── Toma de Inventario ───────────────────────────────────────────────────────

export interface TomaInventarioListadoDTO {
  id: number
  idAlmacen: number
  fechaInicio: string
  fechaFin: string | null
  estado: string
  fechaRegistro: string
}

export interface DetalleTomaInventarioDTO {
  id: number
  idProducto: number
  stockSistema: number
  stockContado: number | null
  diferencia: number | null
  ajustado: boolean
}

export interface HistorialTomaInventarioDTO {
  id: number
  idTomaInventario: number
  idProducto: number
  stockAntes: number
  stockDespues: number
  fecha: string
}

export interface TomaInventarioDetalleDTO {
  id: number
  idAlmacen: number
  fechaInicio: string
  fechaFin: string | null
  observacion: string | null
  estado: string
  idUsuario: number | null
  fechaRegistro: string
  detalles: DetalleTomaInventarioDTO[]
  historial: HistorialTomaInventarioDTO[]
}

export interface AbrirTomaInventarioDTO {
  idAlmacen: number
  observacion?: string | null
  idUsuario?: number | null
}

// ── Solicitud de Traslado ────────────────────────────────────────────────────

export interface SolicitudTrasladoListadoDTO {
  id: number
  idAlmacenOrigen: number
  idAlmacenDestino: number
  fechaSolicitud: string
  estado: string
  fechaRegistro: string
}

export interface DetalleSolicitudTrasladoDTO {
  id: number
  numeroItem: number
  idProducto: number
  idUnidadMedida: number
  cantidad: number
}

export interface SolicitudTrasladoDetalleDTO {
  id: number
  idAlmacenOrigen: number
  idAlmacenDestino: number
  fechaSolicitud: string
  fechaAprobacion: string | null
  observacion: string | null
  estado: string
  idMovimientoInventario: number | null
  idUsuarioSolicita: number | null
  idUsuarioAprueba: number | null
  fechaRegistro: string
  detalles: DetalleSolicitudTrasladoDTO[]
}

export interface RegistrarDetalleSolicitudTrasladoDTO {
  numeroItem: number
  idProducto: number
  idUnidadMedida: number
  cantidad: number
}

export interface RegistrarSolicitudTrasladoDTO {
  idAlmacenOrigen: number
  idAlmacenDestino: number
  fechaSolicitud: string
  observacion?: string | null
  idUsuarioSolicita?: number | null
  detalles: RegistrarDetalleSolicitudTrasladoDTO[]
}

// ── API Functions ────────────────────────────────────────────────────────────

// Catálogos
export const getTiposOperacion = async (): Promise<TipoOperacionDTO[]> => {
  const res = await almacenApi.get<TipoOperacionDTO[]>('/catalogos/tipos-operacion')
  return res.data
}

export const getMotivos = async (idTipoOperacion?: number): Promise<MotivoMovimientoDTO[]> => {
  const res = await almacenApi.get<MotivoMovimientoDTO[]>('/catalogos/motivos', {
    params: idTipoOperacion != null ? { idTipoOperacion } : undefined,
  })
  return res.data
}

/** Crea registros desde las filas de un Excel. Con soloValidar devuelve la vista previa sin guardar. */
export const importarAlmacen = (recurso: string) =>
  async (filas: FilaImportada[], soloValidar: boolean): Promise<ResultadoImportacion> => {
    const res = await almacenApi.post<ResultadoImportacion>(`${recurso}/importar`, { filas, soloValidar })
    return res.data
  }

// Movimientos
export const getMovimientos = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<MovimientoListadoDTO>> => {
  const res = await almacenApi.get<RespuestaPaginada<MovimientoListadoDTO>>('/movimientos', { params: filtro })
  return res.data
}

export const getMovimientoDetalle = async (id: number): Promise<MovimientoDetalleDTO> => {
  const res = await almacenApi.get<MovimientoDetalleDTO>(`/movimientos/${id}`)
  return res.data
}

export const registrarMovimiento = async (datos: RegistrarMovimientoDTO): Promise<number> => {
  const res = await almacenApi.post<number>('/movimientos', datos)
  return res.data
}

export const aplicarMovimiento = async (id: number): Promise<void> => {
  await almacenApi.patch(`/movimientos/${id}/aplicar`)
}

export const anularMovimiento = async (id: number): Promise<void> => {
  await almacenApi.delete(`/movimientos/${id}`)
}

// Tomas de Inventario
export const getTomasInventario = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<TomaInventarioListadoDTO>> => {
  const res = await almacenApi.get<RespuestaPaginada<TomaInventarioListadoDTO>>('/tomas-inventario', { params: filtro })
  return res.data
}

export const getTomaInventarioDetalle = async (id: number): Promise<TomaInventarioDetalleDTO> => {
  const res = await almacenApi.get<TomaInventarioDetalleDTO>(`/tomas-inventario/${id}`)
  return res.data
}

export const abrirTomaInventario = async (datos: AbrirTomaInventarioDTO): Promise<number> => {
  const res = await almacenApi.post<number>('/tomas-inventario/abrir', datos)
  return res.data
}

/** Cierra la toma: exige todo contado y ajusta el stock de las diferencias pendientes. */
export const cerrarTomaInventario = async (id: number): Promise<void> => {
  await almacenApi.patch(`/tomas-inventario/${id}/cerrar`)
}

export const registrarConteoToma = async (idToma: number, idDetalle: number, stockContado: number): Promise<void> => {
  await almacenApi.patch(`/tomas-inventario/${idToma}/conteo`, { idDetalle, stockContado })
}

/** Ajusta el stock de un producto a lo contado. */
export const ajustarDetalleToma = async (idToma: number, idDetalle: number): Promise<void> => {
  await almacenApi.post(`/tomas-inventario/${idToma}/detalles/${idDetalle}/ajustar`)
}

// Solicitudes de Traslado
export const getSolicitudesTraslado = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<SolicitudTrasladoListadoDTO>> => {
  const res = await almacenApi.get<RespuestaPaginada<SolicitudTrasladoListadoDTO>>('/solicitudes-traslado', { params: filtro })
  return res.data
}

export const getSolicitudTrasladoDetalle = async (id: number): Promise<SolicitudTrasladoDetalleDTO> => {
  const res = await almacenApi.get<SolicitudTrasladoDetalleDTO>(`/solicitudes-traslado/${id}`)
  return res.data
}

export const registrarSolicitudTraslado = async (datos: RegistrarSolicitudTrasladoDTO): Promise<number> => {
  const res = await almacenApi.post<number>('/solicitudes-traslado', datos)
  return res.data
}

export const aprobarSolicitud = async (id: number): Promise<void> => {
  await almacenApi.patch(`/solicitudes-traslado/${id}/aprobar`, {})
}

export const rechazarSolicitud = async (id: number): Promise<void> => {
  await almacenApi.patch(`/solicitudes-traslado/${id}/rechazar`, {})
}

/**
 * Completa la solicitud. Sin idMovimientoInventario se crea y aplica la transferencia
 * con los productos de la solicitud (mueve el stock entre almacenes).
 */
export const completarSolicitud = async (id: number, idMovimientoInventario?: number | null): Promise<void> => {
  await almacenApi.patch(`/solicitudes-traslado/${id}/completar`, { idMovimientoInventario: idMovimientoInventario ?? null })
}
