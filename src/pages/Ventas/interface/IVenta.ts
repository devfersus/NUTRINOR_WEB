// ─── CATÁLOGOS ────────────────────────────────────────────────
export interface TipoComprobanteDTO {
  id: number
  nombre: string
  codigoSunat: string | null
  esElectronico: boolean
  activo: boolean
}

export interface SerieDTO {
  id: number
  serie: string
  idTipoComprobante: number
  nombreTipoComprobante: string
  correlativo: number
  activo: boolean
}

export interface AfectacionIgvDTO {
  id: number
  nombre: string
  idTipoImpuesto: number
  esGratuito: boolean
  codigoSunat: string | null
}

// ─── LISTADO ──────────────────────────────────────────────────
export interface VentaListadoDTO {
  id: number
  numeroComprobante: string
  nombreTipoComprobante: string
  fechaEmision: string
  idCliente: number
  nombreCliente: string | null
  documentoCliente: string | null
  total: number
  saldoPendiente: number
  estado: string
  esCredito: boolean
}

// ─── DETALLE ──────────────────────────────────────────────────
export interface DetalleVentaDTO {
  id: number
  numeroItem: number
  idProducto: number
  idAlmacen: number
  idUnidadMedida: number
  idAfectacionIgv: number
  cantidad: number
  cantidadBase: number
  precioUnitario: number
  tipoDescuento: string
  valorDescuento: number
  descuento: number
  importe: number
  costoUnitario: number | null
  idProductoLote: number | null
}

export interface CuotaVentaDTO {
  id: number
  numero: number
  monto: number
  fechaLimite: string
  pagado: boolean
}

export interface VentaDetalleDTO {
  id: number
  idTipoComprobante: number
  idSerie: number
  serie: string
  numero: number | null
  numeroComprobante: string
  idCliente: number
  nombreCliente: string | null
  documentoCliente: string | null
  direccionCliente: string | null
  idMoneda: number
  tipoCambio: number
  idAlmacen: number
  idEmpleado: number | null
  fechaEmision: string
  fechaVencimiento: string | null
  diasCredito: number | null
  esCredito: boolean
  observacion: string | null
  origenVenta: string
  igvIncluido: boolean
  tipoImpresion: string
  subtotal: number
  igv: number
  isc: number
  icbper: number
  descuentoGlobal: number
  descuentoTotal: number
  total: number
  montoPagado: number
  saldoPendiente: number
  estado: string
  detalles: DetalleVentaDTO[]
  cuotas: CuotaVentaDTO[]
}

// ─── PROFORMAS ────────────────────────────────────────────────
export interface ProformaListadoDTO {
  id: number
  numeroProforma: string
  fechaEmision: string
  fechaExpiracion: string | null
  idCliente: number
  total: number
  estado: string
  idVenta: number | null
}

export interface DetalleProformaDTO {
  id: number
  numeroItem: number
  idProducto: number
  idAlmacen: number
  idUnidadMedida: number
  idAfectacionIgv: number
  cantidad: number
  precioUnitario: number
  descuento: number
  importe: number
}

export interface ProformaDetalleDTO {
  id: number
  idSerie: number
  serie: string
  numero: number | null
  numeroProforma: string
  idCliente: number
  idMoneda: number
  fechaEmision: string
  fechaExpiracion: string | null
  observacion: string | null
  igvIncluido: boolean
  tipoImpresion: string
  subtotal: number
  igv: number
  total: number
  estado: string
  idVenta: number | null
  archivoAdjunto: string | null
  idUsuario: number | null
  fechaRegistro: string
  detalles: DetalleProformaDTO[]
}

export interface RegistrarDetalleProformaDTO {
  numeroItem: number
  idProducto: number
  idAlmacen: number
  idUnidadMedida: number
  idAfectacionIgv: number
  cantidad: number
  precioUnitario: number
  descuento: number
}

export interface RegistrarProformaDTO {
  idSerie: number
  serie: string
  idCliente: number
  idMoneda: number
  fechaEmision: string
  fechaExpiracion?: string | null
  observacion?: string | null
  igvIncluido: boolean
  tipoImpresion: string
  subtotal: number
  igv: number
  total: number
  idUsuario?: number | null
  detalles: RegistrarDetalleProformaDTO[]
}

// ─── REGISTRAR ────────────────────────────────────────────────
export interface RegistrarDetalleVentaDTO {
  numeroItem: number
  idProducto: number
  idAlmacen: number
  idUnidadMedida: number
  idAfectacionIgv: number
  cantidad: number
  cantidadBase: number
  precioUnitario: number
  tipoDescuento: string   // 'N' | 'P' | 'M'
  valorDescuento: number
  descuento: number
  costoUnitario?: number | null
  idProductoLote?: number | null
}

export interface RegistrarVentaDTO {
  idTipoComprobante: number
  idSerie: number
  serie: string
  idCliente: number
  idMoneda: number
  tipoCambio: number
  idAlmacen: number
  idEmpleado?: number | null
  fechaEmision: string
  fechaVencimiento?: string | null
  diasCredito?: number | null
  esCredito: boolean
  observacion?: string | null
  nombreCliente?: string | null
  documentoCliente?: string | null
  direccionCliente?: string | null
  origenVenta: string
  igvIncluido: boolean
  tipoImpresion: string
  subtotal: number
  igv: number
  isc: number
  icbper: number
  descuentoGlobal: number
  descuentoTotal: number
  total: number
  idCaja?: number | null
  idUsuario?: number | null
  detalles: RegistrarDetalleVentaDTO[]
  cuotas: []
}
