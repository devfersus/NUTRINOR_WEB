import { produccionApi } from '../../../shared/api/nutrinorApi'
import type { RespuestaPaginada, FiltroPaginado } from '../../../shared/types/pagination'

// ─── LOTES ────────────────────────────────────────────────────
export interface LoteProduccionListadoDTO {
  idLoteProduccion: number
  numeroLote: string
  idProducto: number
  idAlmacen: number
  cantidadPlanificada: number
  cantidadProducida: number
  fechaInicio: string
  fechaFin: string | null
  costoTotal: number
  estado: string
  fechaRegistro: string
}

export interface CompletarLoteDTO {
  cantidadProducida: number
  costoTotal: number
  fechaFin: string
}

export interface RegistrarLoteDTO {
  numeroLote: string
  idProducto: number
  idAlmacen: number
  cantidadPlanificada: number
  fechaInicio: string
  observacion?: string | null
  idUsuario?: number | null
  idFormula?: number | null
  pasos: unknown[]
}

export const getLotes = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<LoteProduccionListadoDTO>> => {
  const res = await produccionApi.get<RespuestaPaginada<LoteProduccionListadoDTO>>('/lotes', { params: filtro })
  return res.data
}

export const crearLote = async (datos: RegistrarLoteDTO): Promise<number> => {
  const res = await produccionApi.post<{ id: number }>('/lotes', datos)
  return res.data.id
}

export const iniciarLote = async (id: number): Promise<void> => {
  await produccionApi.patch(`/lotes/${id}/iniciar`)
}

export const completarLote = async (id: number, datos: CompletarLoteDTO): Promise<void> => {
  await produccionApi.patch(`/lotes/${id}/completar`, datos)
}

export const anularLote = async (id: number): Promise<void> => {
  await produccionApi.delete(`/lotes/${id}`)
}

// ─── FÓRMULAS ─────────────────────────────────────────────────
export interface FormulaBalanceadoListadoDTO {
  id: number
  nombre: string
  descripcion: string | null
  idProducto: number
  totalInsumos: number
  activo: boolean
  fechaRegistro: string
}

export interface FormulaInsumoDTO {
  idFormulaInsumo: number
  idProducto: number
  idAlmacen: number
  idUnidadMedida: number
  cantidad: number
  descripcion: string | null
}

export interface FormulaBalanceadoDetalleDTO {
  id: number
  nombre: string
  descripcion: string | null
  idProducto: number
  activo: boolean
  fechaRegistro: string
  insumos: FormulaInsumoDTO[]
}

export interface RegistrarFormulaInsumoDTO {
  idProducto: number
  idAlmacen: number
  idUnidadMedida: number
  cantidad: number
  descripcion?: string | null
}

export interface RegistrarFormulaDTO {
  nombre: string
  descripcion?: string | null
  idProducto: number
  insumos: RegistrarFormulaInsumoDTO[]
}

export const getFormulas = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<FormulaBalanceadoListadoDTO>> => {
  const res = await produccionApi.get<RespuestaPaginada<FormulaBalanceadoListadoDTO>>('/formulas', { params: filtro })
  return res.data
}

export const getFormulasActivas = async (): Promise<FormulaBalanceadoListadoDTO[]> => {
  const res = await produccionApi.get<FormulaBalanceadoListadoDTO[]>('/formulas/activas')
  return res.data
}

export const getFormulaDetalle = async (id: number): Promise<FormulaBalanceadoDetalleDTO> => {
  const res = await produccionApi.get<FormulaBalanceadoDetalleDTO>(`/formulas/${id}`)
  return res.data
}

export const crearFormula = async (datos: RegistrarFormulaDTO): Promise<number> => {
  const res = await produccionApi.post<{ id: number }>('/formulas', datos)
  return res.data.id
}

export const actualizarFormula = async (id: number, datos: RegistrarFormulaDTO): Promise<void> => {
  await produccionApi.put(`/formulas/${id}`, datos)
}

export const activarFormula = async (id: number): Promise<void> => {
  await produccionApi.patch(`/formulas/${id}/activar`)
}

export const desactivarFormula = async (id: number): Promise<void> => {
  await produccionApi.patch(`/formulas/${id}/desactivar`)
}
