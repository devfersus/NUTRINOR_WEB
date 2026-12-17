import { bancosApi } from '../../../shared/api/nutrinorApi'
import type { RespuestaPaginada, FiltroPaginado } from '../../../shared/types/pagination'

// ── Catálogos ────────────────────────────────────────────────
export interface TipoCuentaDTO { id: number; nombre: string }
export interface MonedaDTO     { id: number; nombre: string; simbolo: string; codigoIso: string; activo: boolean }

// ── Cuentas Financieras ──────────────────────────────────────
export interface CuentaFinancieraListadoDTO {
  id: number
  nombre: string
  idTipoCuenta: number
  idMoneda: number
  numeroCuenta: string | null
  saldoActual: number
  activo: boolean
}

export interface RegistrarCuentaFinancieraDTO {
  nombre: string
  idTipoCuenta: number
  idMoneda: number
  numeroCuenta?: string | null
  saldoInicial?: number
}

export interface ActualizarCuentaFinancieraDTO {
  nombre: string
  idTipoCuenta: number
  idMoneda: number
  numeroCuenta?: string | null
  activo: boolean
}

// ── Movimientos ──────────────────────────────────────────────
export interface MovimientoFinancieroListadoDTO {
  id: number
  esIngreso: boolean
  idCuenta: number | null
  idConcepto: number
  idMetodoPago: number
  idMoneda: number
  monto: number
  fecha: string
  glosa: string | null
  eliminado: boolean
}

// ── Catálogos API ────────────────────────────────────────────
export const getTiposCuenta = async (): Promise<TipoCuentaDTO[]> => {
  const res = await bancosApi.get<TipoCuentaDTO[]>('/catalogos/tipos-cuenta')
  return res.data
}

export const getMonedas = async (): Promise<MonedaDTO[]> => {
  const res = await bancosApi.get<MonedaDTO[]>('/catalogos/monedas')
  return res.data
}

// ── Cuentas API ──────────────────────────────────────────────
export const getCuentas = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<CuentaFinancieraListadoDTO>> => {
  const res = await bancosApi.get<RespuestaPaginada<CuentaFinancieraListadoDTO>>('/cuentas', { params: filtro })
  return res.data
}

export const getCuentasActivas = async (): Promise<CuentaFinancieraListadoDTO[]> => {
  const res = await bancosApi.get<CuentaFinancieraListadoDTO[]>('/cuentas/activas')
  return res.data
}

export const crearCuenta = async (data: RegistrarCuentaFinancieraDTO): Promise<number> => {
  const res = await bancosApi.post<{ id: number }>('/cuentas', data)
  return res.data.id
}

export const actualizarCuenta = async (id: number, data: ActualizarCuentaFinancieraDTO): Promise<void> => {
  await bancosApi.put(`/cuentas/${id}`, data)
}

export const desactivarCuenta = async (id: number): Promise<void> => {
  await bancosApi.patch(`/cuentas/${id}/desactivar`)
}

export const getMovimientosFinancieros = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<MovimientoFinancieroListadoDTO>> => {
  const res = await bancosApi.get<RespuestaPaginada<MovimientoFinancieroListadoDTO>>('/movimientos', { params: filtro })
  return res.data
}

export const eliminarMovimiento = async (id: number): Promise<void> => {
  await bancosApi.delete(`/movimientos/${id}`)
}

// ─── MÉTODOS DE PAGO ──────────────────────────────────────────
export interface MetodoPagoDTO { id: number; nombre: string; activo: boolean }

export const getMetodosPago = async (): Promise<MetodoPagoDTO[]> => {
  const res = await bancosApi.get<MetodoPagoDTO[]>('/catalogos/metodos-pago')
  return res.data
}

export const restaurarMovimiento = async (id: number): Promise<void> => {
  await bancosApi.patch(`/movimientos/${id}/restaurar`)
}
