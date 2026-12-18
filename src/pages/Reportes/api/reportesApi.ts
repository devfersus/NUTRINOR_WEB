import { reportesApi } from '../../../shared/api/nutrinorApi'

export type Periodo = 'diario' | 'semanal' | 'mensual'

export interface VentaVendedorDTO {
  vendedor: string
  cantidadVentas: number
  total: number
  ventaNeta: number
  costo: number
  ganancia: number
}

export interface VentaProductoDTO {
  idProducto: number
  producto: string
  unidad: string
  cantidad: number
  total: number
  ventaNeta: number
  costo: number
  ganancia: number
}

export interface PerdidaDTO {
  fecha: string
  documento: string
  motivo: string
  producto: string
  almacen: string
  unidad: string
  cantidad: number
  costo: number
}

export interface VentaEliminadaDTO {
  id: number
  numeroComprobante: string
  fechaEmision: string
  fechaEliminacion: string
  cliente: string
  vendedor: string
  estabaEmitida: boolean
  total: number
}

export interface ReporteVentasDTO {
  periodo: Periodo
  desde: string
  hasta: string
  resumen: {
    cantidadVentas: number
    totalVentas: number
    ventaNeta: number
    costo: number
    ganancia: number
    totalPerdidas: number
    cantidadEliminadas: number
    totalEliminadas: number
  }
  porVendedor: VentaVendedorDTO[]
  porProducto: VentaProductoDTO[]
  perdidas: PerdidaDTO[]
  eliminadas: VentaEliminadaDTO[]
}

/** fecha: cualquier día del periodo (yyyy-mm-dd). */
export const getReporteVentas = async (periodo: Periodo, fecha: string): Promise<ReporteVentasDTO> => {
  const res = await reportesApi.get<ReporteVentasDTO>('/ventas', { params: { periodo, fecha } })
  return res.data
}
