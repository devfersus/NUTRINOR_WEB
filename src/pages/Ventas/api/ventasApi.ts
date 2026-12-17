import { ventasApi } from '../../../shared/api/nutrinorApi'
import type { RespuestaPaginada, FiltroPaginado } from '../../../shared/types/pagination'
import type {
  VentaListadoDTO, VentaDetalleDTO, RegistrarVentaDTO,
  TipoComprobanteDTO, SerieDTO, AfectacionIgvDTO,
  ProformaListadoDTO, ProformaDetalleDTO, RegistrarProformaDTO,
} from '../interface/IVenta'

export type { VentaListadoDTO, ProformaListadoDTO, ProformaDetalleDTO }

// ─── VENTAS ───────────────────────────────────────────────────
export const getVentas = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<VentaListadoDTO>> => {
  const res = await ventasApi.get<RespuestaPaginada<VentaListadoDTO>>('', { params: filtro })
  return res.data
}

export const getVentaDetalle = async (id: number): Promise<VentaDetalleDTO> => {
  const res = await ventasApi.get<VentaDetalleDTO>(`/${id}`)
  return res.data
}

export const crearVenta = async (datos: RegistrarVentaDTO): Promise<number> => {
  const res = await ventasApi.post<{ id: number }>('', datos)
  return res.data.id
}

export const eliminarVenta = async (id: number): Promise<void> => {
  await ventasApi.delete(`/${id}`)
}

/** Emite la venta: descuenta stock y genera el comprobante. */
export const emitirVenta = async (id: number): Promise<void> => {
  await ventasApi.post(`/${id}/emitir`)
}

/** Registra un cobro de una venta emitida. idCuenta null = caja (efectivo). */
export const cobrarVenta = async (
  id: number,
  datos: { monto: number; idMetodoPago: number; idCuenta: number | null; glosa: string | null },
): Promise<void> => {
  await ventasApi.post(`/${id}/cobros`, datos)
}

/** Crea una venta (sin emitir) a partir de la proforma. */
export const convertirProformaEnVenta = async (idProforma: number, idSerie: number, idAlmacen?: number): Promise<number> => {
  const res = await ventasApi.post<{ idVenta: number }>(`/proformas/${idProforma}/convertir-venta`, null, {
    params: { idSerie, idAlmacen },
  })
  return res.data.idVenta
}

// ─── PROFORMAS ────────────────────────────────────────────────
export const getProformas = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<ProformaListadoDTO>> => {
  const res = await ventasApi.get<RespuestaPaginada<ProformaListadoDTO>>('/proformas', { params: filtro })
  return res.data
}

export const getProformaDetalle = async (id: number): Promise<ProformaDetalleDTO> => {
  const res = await ventasApi.get<ProformaDetalleDTO>(`/proformas/${id}`)
  return res.data
}

export const crearProforma = async (datos: RegistrarProformaDTO): Promise<number> => {
  const res = await ventasApi.post<{ id: number }>('/proformas', datos)
  return res.data.id
}

export const eliminarProforma = async (id: number): Promise<void> => {
  await ventasApi.delete(`/proformas/${id}`)
}

// ─── TICKET ESC/POS ───────────────────────────────────────────
export const getTicketPreview = async (id: number): Promise<{ preview: string }> => {
  const res = await ventasApi.get<{ preview: string }>(`/${id}/ticket/preview`)
  return res.data
}

export const getTicketEscpos = async (id: number): Promise<ArrayBuffer> => {
  const res = await ventasApi.get<ArrayBuffer>(`/${id}/ticket/escpos`, {
    responseType: 'arraybuffer',
  })
  return res.data
}

// ─── CATÁLOGOS ────────────────────────────────────────────────
export const getTiposComprobante = async (): Promise<TipoComprobanteDTO[]> => {
  const res = await ventasApi.get<TipoComprobanteDTO[]>('/catalogos/tipos-comprobante')
  return res.data
}

export const getSeriesVenta = async (): Promise<SerieDTO[]> => {
  const res = await ventasApi.get<SerieDTO[]>('/catalogos/series')
  return res.data
}

export const getAfectacionesIgv = async (): Promise<AfectacionIgvDTO[]> => {
  const res = await ventasApi.get<AfectacionIgvDTO[]>('/catalogos/afectaciones-igv')
  return res.data
}
