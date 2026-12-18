import { inventarioApi } from '../../../shared/api/nutrinorApi'
import type { FilaImportada, ResultadoImportacion } from '../../../shared/components/BotonImportarExcel'
import type { RespuestaPaginada, FiltroPaginado } from '../../../shared/types/pagination'
import type {
  ProductoListadoDTO, ProductoDetalleDTO, RegistrarProductoDTO,
  KardexListadoDTO, CategoriaDTO, AlmacenDTO, UnidadMedidaDTO,
  DescuentoListadoDTO, DescuentoDetalleDTO, RegistrarDescuentoDTO, ActualizarDescuentoDTO,
  BonificacionListadoDTO, BonificacionDetalleDTO, RegistrarBonificacionDTO, ActualizarBonificacionDTO,
} from '../interface/IInventario'

// ─── PRODUCTOS ───────────────────────────────────────────────
export const getProductos = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<ProductoListadoDTO>> => {
  const res = await inventarioApi.get<RespuestaPaginada<ProductoListadoDTO>>('/productos', { params: filtro })
  return res.data
}

export const getProductoDetalle = async (id: number): Promise<ProductoDetalleDTO> => {
  const res = await inventarioApi.get<ProductoDetalleDTO>(`/productos/${id}`)
  return res.data
}

export const registrarProducto = async (datos: RegistrarProductoDTO): Promise<number> => {
  const res = await inventarioApi.post<number>('/productos', datos)
  return res.data
}

export const actualizarProducto = async (id: number, datos: RegistrarProductoDTO): Promise<void> => {
  await inventarioApi.put(`/productos/${id}`, datos)
}

export const eliminarProducto = async (id: number): Promise<void> => {
  await inventarioApi.delete(`/productos/${id}`)
}

export const getProductosActivos = async (): Promise<ProductoListadoDTO[]> => {
  const res = await inventarioApi.get<ProductoListadoDTO[]>('/productos/activos')
  return res.data
}

// ─── CARGA DESDE EXCEL ───────────────────────────────────────
/** Función que envía las filas de un Excel al recurso indicado (ver importaciones.ts). */
export const importarInventario = (recurso: string) =>
  async (filas: FilaImportada[], soloValidar: boolean): Promise<ResultadoImportacion> => {
    const res = await inventarioApi.post<ResultadoImportacion>(`${recurso}/importar`, { filas, soloValidar })
    return res.data
  }

// ─── KARDEX ──────────────────────────────────────────────────
export const getKardex = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<KardexListadoDTO>> => {
  const res = await inventarioApi.get<RespuestaPaginada<KardexListadoDTO>>('/kardex', { params: filtro })
  return res.data
}

export const getKardexProducto = async (idProducto: number): Promise<KardexListadoDTO[]> => {
  const res = await inventarioApi.get<KardexListadoDTO[]>(`/kardex/producto/${idProducto}`)
  return res.data
}

// ─── CATÁLOGOS ────────────────────────────────────────────────
export const getCategorias = async (todos = false): Promise<CategoriaDTO[]> => {
  const res = await inventarioApi.get<CategoriaDTO[]>('/catalogos/categorias', { params: todos ? { todos } : undefined })
  return res.data
}

export const registrarCategoria = async (datos: { descripcion: string }): Promise<number> => {
  const res = await inventarioApi.post<number>('/catalogos/categorias', datos)
  return res.data
}

export const actualizarCategoria = async (id: number, datos: { descripcion: string; activo: boolean }): Promise<void> => {
  await inventarioApi.put(`/catalogos/categorias/${id}`, datos)
}

/** todos = true incluye inactivos (pantalla de mantenimiento) */
export const getAlmacenes = async (todos = false): Promise<AlmacenDTO[]> => {
  const res = await inventarioApi.get<AlmacenDTO[]>('/catalogos/almacenes', { params: todos ? { todos } : undefined })
  return res.data
}

export const registrarAlmacen = async (datos: { nombre: string; ubicacion?: string }): Promise<number> => {
  const res = await inventarioApi.post<{ id: number }>('/catalogos/almacenes', datos)
  return res.data.id
}

export const actualizarAlmacen = async (id: number, datos: { nombre: string; ubicacion?: string | null; activo: boolean }): Promise<void> => {
  await inventarioApi.put(`/catalogos/almacenes/${id}`, datos)
}

export const getUnidadesMedida = async (todos = false): Promise<UnidadMedidaDTO[]> => {
  const res = await inventarioApi.get<UnidadMedidaDTO[]>('/catalogos/unidades-medida', { params: todos ? { todos } : undefined })
  return res.data
}

export const getUnidadesSunat = async (): Promise<{ id: string; descripcion: string }[]> => {
  const res = await inventarioApi.get<{ id: string; descripcion: string }[]>('/catalogos/unidades-sunat')
  return res.data
}

export const registrarUnidadMedida = async (datos: { nombre: string; abreviatura: string; idUnidadSunat?: string }): Promise<number> => {
  const res = await inventarioApi.post<{ id: number }>('/catalogos/unidades-medida', datos)
  return res.data.id
}

export const actualizarUnidadMedida = async (id: number, datos: { nombre: string; abreviatura: string; idUnidadSunat?: string | null; activo: boolean }): Promise<void> => {
  await inventarioApi.put(`/catalogos/unidades-medida/${id}`, datos)
}

// ─── DESCUENTOS ───────────────────────────────────────────────
export const getDescuentos = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<DescuentoListadoDTO>> => {
  const res = await inventarioApi.get<RespuestaPaginada<DescuentoListadoDTO>>('/descuentos', { params: filtro })
  return res.data
}

export const getDescuentoDetalle = async (id: number): Promise<DescuentoDetalleDTO> => {
  const res = await inventarioApi.get<DescuentoDetalleDTO>(`/descuentos/${id}`)
  return res.data
}

export const crearDescuento = async (datos: RegistrarDescuentoDTO): Promise<number> => {
  const res = await inventarioApi.post<{ id: number }>('/descuentos', datos)
  return res.data.id
}

export const actualizarDescuento = async (id: number, datos: ActualizarDescuentoDTO): Promise<void> => {
  await inventarioApi.put(`/descuentos/${id}`, datos)
}

export const activarDescuento = async (id: number): Promise<void> => {
  await inventarioApi.patch(`/descuentos/${id}/activar`)
}

export const desactivarDescuento = async (id: number): Promise<void> => {
  await inventarioApi.patch(`/descuentos/${id}/desactivar`)
}

// ─── BONIFICACIONES ───────────────────────────────────────────
export const getBonificaciones = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<BonificacionListadoDTO>> => {
  const res = await inventarioApi.get<RespuestaPaginada<BonificacionListadoDTO>>('/bonificaciones', { params: filtro })
  return res.data
}

export const getBonificacionesVigentes = async (): Promise<BonificacionListadoDTO[]> => {
  const res = await inventarioApi.get<BonificacionListadoDTO[]>('/bonificaciones/vigentes')
  return res.data
}

export const getBonificacionesProducto = async (idProducto: number): Promise<BonificacionDetalleDTO[]> => {
  const res = await inventarioApi.get<BonificacionDetalleDTO[]>(`/bonificaciones/producto/${idProducto}`)
  return res.data
}

export const getBonificacionDetalle = async (id: number): Promise<BonificacionDetalleDTO> => {
  const res = await inventarioApi.get<BonificacionDetalleDTO>(`/bonificaciones/${id}`)
  return res.data
}

export const crearBonificacion = async (datos: RegistrarBonificacionDTO): Promise<number> => {
  const res = await inventarioApi.post<{ id: number }>('/bonificaciones', datos)
  return res.data.id
}

export const actualizarBonificacion = async (id: number, datos: ActualizarBonificacionDTO): Promise<void> => {
  await inventarioApi.put(`/bonificaciones/${id}`, datos)
}

export const activarBonificacion = async (id: number): Promise<void> => {
  await inventarioApi.patch(`/bonificaciones/${id}/activar`)
}

export const desactivarBonificacion = async (id: number): Promise<void> => {
  await inventarioApi.patch(`/bonificaciones/${id}/desactivar`)
}

export const restaurarProducto = async (id: number): Promise<void> => {
  await inventarioApi.patch(`/productos/${id}/restaurar`)
}
