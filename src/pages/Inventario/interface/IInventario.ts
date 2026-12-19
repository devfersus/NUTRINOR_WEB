export interface ProductoListadoDTO {
  id: number
  descripcion: string
  idTipoProducto: number
  idCategoria: number | null
  idUnidadMedida: number
  codigoBarra: string | null
  codigoInterno: string | null
  precioVenta: number
  precioCompra: number
  costoPromedio: number
  activo: boolean
  /** Almacén habitual: solo se propone, el producto puede tener stock en otros */
  idAlmacen: number | null
}

export interface ProductoDetalleDTO {
  id: number
  descripcion: string
  idTipoProducto: number
  idCategoria: number | null
  idUnidadMedida: number
  codigoBarra: string | null
  codigoInterno: string | null
  precioVenta: number
  precioCompra: number
  costoPromedio: number
  porcentajeGanancia: number
  stockMinimo: number
  stockMaximo: number | null
  idTipoImpuestoVenta: number
  afectoIcbper: boolean
  activo: boolean
  fechaRegistro: string
  idAlmacen: number | null
}

export interface RegistrarProductoDTO {
  descripcion: string
  idTipoProducto: number
  idCategoria?: number
  idUnidadMedida: number
  codigoBarra?: string
  codigoInterno?: string
  precioVenta: number
  precioCompra: number
  porcentajeGanancia: number
  stockMinimo: number
  idTipoImpuestoVenta: number
  afectoIcbper: boolean
  idAlmacen?: number
}

export interface KardexListadoDTO {
  id: number
  idProducto: number
  idAlmacen: number
  idProductoLote: number | null
  fechaHora: string
  tipoMovimiento: string   // 'E' = Entrada, 'S' = Salida
  origen: string
  idOrigen: number | null
  descripcion: string | null
  cantidad: number
  precioCompra: number
  saldo: number
}

export interface CategoriaDTO {
  id: number
  descripcion: string
  activo: boolean
}

export interface AlmacenDTO {
  id: number
  nombre: string
  ubicacion: string | null
  activo: boolean
}

export interface UnidadMedidaDTO {
  id: number
  nombre: string
  abreviatura: string
  idUnidadSunat: string | null
  activo: boolean
}

export interface DescuentoListadoDTO {
  id: number
  tipoValor: string        // 'P' = porcentaje, 'M' = monto
  valor: number
  fechaDesde: string       // DateOnly serializado como "YYYY-MM-DD"
  fechaHasta: string
  limiteUso: number | null
  vecesUsado: number
  aplicarA: string         // 'P' = productos, 'C' = categorías
  activo: boolean
  fechaCreacion: string
}

export interface DescuentoDetalleDTO extends DescuentoListadoDTO {
  idProductos: number[]
  idCategorias: number[]
}

export interface RegistrarDescuentoDTO {
  tipoValor: string
  valor: number
  fechaDesde: string
  fechaHasta: string
  limiteUso?: number | null
  aplicarA: string
  idProductos: number[]
  idCategorias: number[]
}

export interface ActualizarDescuentoDTO {
  tipoValor: string
  valor: number
  fechaDesde: string
  fechaHasta: string
  limiteUso?: number | null
}

// ─── BONIFICACIONES ───────────────────────────────────────────
export interface BonificacionListadoDTO {
  id: number
  nombre: string
  tipoBonificacion: string   // 'P' = producto gratis, 'M' = rebate monetario
  cantidadMinima: number
  idUnidadMedida: number
  fechaDesde: string
  fechaHasta: string
  limiteUso: number | null
  vecesUsado: number
  aplicarA: string           // 'P' = productos, 'C' = categorías
  activo: boolean
  fechaCreacion: string
}

export interface BonificacionDetalleDTO extends BonificacionListadoDTO {
  idProductoBonificacion: number | null
  cantidadBonificacion: number | null
  valorBonificacion: number | null
  esPorcentaje: boolean
  idProductos: number[]
  idCategorias: number[]
}

export interface RegistrarBonificacionDTO {
  nombre: string
  tipoBonificacion: string
  idProductoBonificacion?: number | null
  cantidadBonificacion?: number | null
  valorBonificacion?: number | null
  esPorcentaje: boolean
  cantidadMinima: number
  idUnidadMedida: number
  fechaDesde: string
  fechaHasta: string
  limiteUso?: number | null
  aplicarA: string
  idProductos: number[]
  idCategorias: number[]
}

export interface ActualizarBonificacionDTO {
  nombre: string
  valorBonificacion?: number | null
  cantidadBonificacion?: number | null
  cantidadMinima: number
  fechaDesde: string
  fechaHasta: string
  limiteUso?: number | null
  idProductos: number[]
  idCategorias: number[]
}
