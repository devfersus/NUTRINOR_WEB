import { actividadApi } from '../../../shared/api/nutrinorApi'
import type { RespuestaPaginada } from '../../../shared/types/pagination'

export type Accion = 'CREO' | 'MODIFICO' | 'ELIMINO' | 'INGRESO' | 'SALIDA' | 'INGRESO_FALLIDO'

export interface CambioCampoDTO {
  campo: string
  antes: string | null
  despues: string | null
}

export interface CambioRegistroDTO {
  registro: string
  referencia: string | null
  accion: Accion
  campos: CambioCampoDTO[]
}

export interface ActividadDTO {
  id: number
  fecha: string
  usuario: string
  accion: Accion
  registro: string
  referencia: string | null
  /** Registros principales adicionales de la misma acción (p. ej. una carga desde Excel). */
  otros: number
  cambios: CambioRegistroDTO[]
}

export interface FiltroActividad {
  desde: string
  hasta: string
  idUsuario?: number
  accion?: Accion
  busqueda?: string
  pagina?: number
  tamanoPagina?: number
}

export const getActividad = async (params: FiltroActividad): Promise<RespuestaPaginada<ActividadDTO>> =>
  (await actividadApi.get<RespuestaPaginada<ActividadDTO>>('', { params })).data
