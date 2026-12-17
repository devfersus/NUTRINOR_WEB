import { cajaApi } from '../../../shared/api/nutrinorApi'
import type { RespuestaPaginada, FiltroPaginado } from '../../../shared/types/pagination'

export interface CajaListadoDTO {
  idCaja: number
  idUsuario: number
  idEmpleado: number | null
  idCuenta: number
  fechaApertura: string
  fechaCierre: string | null
  montoInicial: number
  montoSistema: number | null
  montoContado: number | null
  diferencia: number | null
  estado: string
}

export interface AbrirCajaDTO {
  /** Cuenta donde se deposita el efectivo al cerrar (por defecto CAJA GENERAL) */
  idCuenta: number | null
  /** null = arrastra lo contado en la última caja cerrada */
  montoInicial: number | null
  idEmpleado?: number | null
  observacion?: string | null
}

export const getCajas = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<CajaListadoDTO>> => {
  const res = await cajaApi.get<RespuestaPaginada<CajaListadoDTO>>('', { params: filtro })
  return res.data
}

/** Abre una caja para el usuario de la sesión. */
export const abrirCaja = async (datos: AbrirCajaDTO): Promise<number> => {
  const res = await cajaApi.post<{ id: number }>('/abrir', datos)
  return res.data.id
}

/** Efectivo que debería haber en la caja según sus movimientos. */
export const getEfectivoCaja = async (id: number): Promise<number> => {
  const res = await cajaApi.get<{ montoSistema: number }>(`/${id}/efectivo`)
  return res.data.montoSistema
}

/** Cierra la caja; devuelve la diferencia (contado - sistema). */
export const cerrarCaja = async (id: number, montoContado: number, observacion?: string | null): Promise<number> => {
  const res = await cajaApi.patch<{ diferencia: number }>(`/${id}/cerrar`, { montoContado, observacion: observacion || null })
  return res.data.diferencia
}
