import { comprasApi } from '../../../shared/api/nutrinorApi'
import type { RespuestaPaginada, FiltroPaginado } from '../../../shared/types/pagination'
import type {
  CompraListadoDTO, CompraDetalleDTO, RegistrarCompraDTO, TipoDocumentoCompraDTO,
} from '../interface/ICompra'

export type { CompraListadoDTO }

export interface OrdenCompraListadoDTO {
  id: number
  serie: string
  correlativo: number
  numeroComprobante: string | null
  idProveedor: number
  fechaOrden: string
  total: number
  estado: string
  fechaRegistro: string
}

export interface CreditoCompraListadoDTO {
  id: number
  asignarA: string            // 'PROVEEDOR' | 'ENTIDAD_FINANCIERA'
  idProveedor: number | null
  idEntidadFinanciera: number | null
  monto: number
  montoPagado: number
  fechaEmision: string
  modoPago: string
  tipoLetra: string
  numeroLetras: number
  estado: string
  fechaRegistro: string
}

// ─── COMPRAS ──────────────────────────────────────────────────
export const getCompras = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<CompraListadoDTO>> => {
  const res = await comprasApi.get<RespuestaPaginada<CompraListadoDTO>>('', { params: filtro })
  return res.data
}

export const getCompraDetalle = async (id: number): Promise<CompraDetalleDTO> => {
  const res = await comprasApi.get<CompraDetalleDTO>(`/${id}`)
  return res.data
}

export const crearCompra = async (datos: RegistrarCompraDTO): Promise<number> => {
  const res = await comprasApi.post<{ id: number }>('', datos)
  return res.data.id
}

export const verificarCompra = async (id: number): Promise<void> => {
  await comprasApi.patch(`/${id}/verificar`)
}

/** Registra (confirma) una compra en borrador: ingresa el stock y, si es al contado, el pago. */
export const registrarCompra = async (id: number, datos: { idMetodoPago: number | null; idCuenta: number | null }): Promise<void> => {
  await comprasApi.post(`/${id}/registrar`, datos)
}

/** Registra un pago a una compra registrada. idCuenta null = caja (efectivo). */
export const pagarCompra = async (
  id: number,
  datos: { monto: number; idMetodoPago: number; idCuenta: number | null; glosa: string | null },
): Promise<void> => {
  await comprasApi.post(`/${id}/pagos`, datos)
}

export const eliminarCompra = async (id: number): Promise<void> => {
  await comprasApi.delete(`/${id}`)
}

// ─── ÓRDENES ──────────────────────────────────────────────────
export const getOrdenes = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<OrdenCompraListadoDTO>> => {
  const res = await comprasApi.get<RespuestaPaginada<OrdenCompraListadoDTO>>('/ordenes', { params: filtro })
  return res.data
}

// ─── CRÉDITOS ─────────────────────────────────────────────────
export const getCreditos = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<CreditoCompraListadoDTO>> => {
  const res = await comprasApi.get<RespuestaPaginada<CreditoCompraListadoDTO>>('/creditos', { params: filtro })
  return res.data
}

export const getCreditosPendientes = async (): Promise<CreditoCompraListadoDTO[]> => {
  const res = await comprasApi.get<CreditoCompraListadoDTO[]>('/creditos/pendientes')
  return res.data
}

export const getCreditosPagados = async (): Promise<CreditoCompraListadoDTO[]> => {
  const res = await comprasApi.get<CreditoCompraListadoDTO[]>('/creditos/pagados')
  return res.data
}

// ─── CATÁLOGOS ────────────────────────────────────────────────
export const getTiposDocumentoCompra = async (): Promise<TipoDocumentoCompraDTO[]> => {
  const res = await comprasApi.get<TipoDocumentoCompraDTO[]>('/catalogos/tipos-documento')
  return res.data
}

// ─── INTERFACES: ORDEN DETALLE ────────────────────────────────
export interface DetalleOrdenCompraDTO {
  id: number
  numeroItem: number
  idProducto: number
  idUnidadMedida: number
  cantidad: number
  importe: number
  tipoIgv: string
  valorCompra: number
  impuesto: number
  precioUnitario: number
  fechaVencimiento: string | null
  codigoLote: string | null
}

export interface OrdenCompraDetalleDTO {
  id: number
  serie: string
  correlativo: number
  numeroComprobante: string | null
  idProveedor: number
  fechaOrden: string
  idMoneda: number
  tipoCambio: number
  idAlmacen: number
  observacion: string | null
  subtotal: number
  igv: number
  total: number
  estado: string
  idCompra: number | null
  idUsuario: number | null
  fechaRegistro: string
  fechaEliminacion: string | null
  detalles: DetalleOrdenCompraDTO[]
}

export interface RegistrarDetalleOrdenCompraDTO {
  numeroItem: number
  idProducto: number
  idUnidadMedida: number
  cantidad: number
  importe: number
  tipoIgv: string
  valorCompra: number
  impuesto: number
  precioUnitario: number
  fechaVencimiento?: string | null
  codigoLote?: string | null
}

export interface RegistrarOrdenCompraDTO {
  idProveedor: number
  fechaOrden: string
  idMoneda: number
  tipoCambio: number
  idAlmacen: number
  observacion?: string | null
  idUsuario?: number | null
  serie: string
  detalles: RegistrarDetalleOrdenCompraDTO[]
}

// ─── INTERFACES: CRÉDITO DETALLE ─────────────────────────────
export interface LetraCreditoDTO {
  id: number
  numeroLetra: number
  documentoReferencia: string | null
  fechaEmision: string
  fechaLimite: string
  importe: number
  montoPagado: number
  estado: string
}

export interface CreditoCompraDetalleDTO {
  id: number
  asignarA: string
  idProveedor: number | null
  idEntidadFinanciera: number | null
  sinComprobante: boolean
  monto: number
  idMoneda: number
  tipoCambio: number
  fechaEmision: string
  modoPago: string
  tipoLetra: string
  numeroLetras: number
  montoPagado: number
  estado: string
  idUsuario: number | null
  fechaRegistro: string
  comprobantes: { id: number; idCompra: number }[]
  letras: LetraCreditoDTO[]
}

export interface RegistrarLetraCreditoDTO {
  numeroLetra: number
  documentoReferencia?: string | null
  fechaEmision: string
  fechaLimite: string
  importe: number
}

export interface RegistrarCreditoCompraDTO {
  asignarA: string
  idProveedor?: number | null
  idEntidadFinanciera?: number | null
  sinComprobante: boolean
  monto: number
  idMoneda: number
  tipoCambio: number
  fechaEmision: string
  modoPago: string
  tipoLetra: string
  numeroLetras: number
  idUsuario?: number | null
  idComprobantes: number[]
  letras: RegistrarLetraCreditoDTO[]
}

export interface PagarLetraCreditoDTO {
  idLetra: number
  montoPagado: number
  /** Por defecto 1 (efectivo) */
  idMetodoPago?: number | null
  /** null = efectivo de la caja abierta */
  idCuenta?: number | null
}

// ─── ÓRDENES CRUD ─────────────────────────────────────────────
export const getOrdenDetalle = async (id: number): Promise<OrdenCompraDetalleDTO> => {
  const res = await comprasApi.get<OrdenCompraDetalleDTO>(`/ordenes/${id}`)
  return res.data
}

export const crearOrden = async (datos: RegistrarOrdenCompraDTO): Promise<number> => {
  const res = await comprasApi.post<{ id: number }>('/ordenes', datos)
  return res.data.id
}

export const eliminarOrden = async (id: number): Promise<void> => {
  await comprasApi.delete(`/ordenes/${id}`)
}

// ─── CRÉDITOS CRUD ────────────────────────────────────────────
export const getCreditoDetalle = async (id: number): Promise<CreditoCompraDetalleDTO> => {
  const res = await comprasApi.get<CreditoCompraDetalleDTO>(`/creditos/${id}`)
  return res.data
}

export const crearCredito = async (datos: RegistrarCreditoCompraDTO): Promise<number> => {
  const res = await comprasApi.post<{ id: number }>('/creditos', datos)
  return res.data.id
}

export const eliminarCredito = async (id: number): Promise<void> => {
  await comprasApi.delete(`/creditos/${id}`)
}

export const pagarLetra = async (datos: PagarLetraCreditoDTO): Promise<void> => {
  await comprasApi.patch('/creditos/letras/pagar', datos)
}
