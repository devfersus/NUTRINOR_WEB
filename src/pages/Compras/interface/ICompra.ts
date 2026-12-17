// ─── CATÁLOGOS ────────────────────────────────────────────────
export interface TipoDocumentoCompraDTO {
  id: number
  nombre: string
  codigoSunat: string | null
  activo: boolean
}

// ─── LISTADO ──────────────────────────────────────────────────
export interface CompraListadoDTO {
  id: number
  idProveedor: number
  tipoCompra: string
  fechaCompra: string
  idTipoDocumentoCompra: number
  numeroDocumento: string | null
  total: number
  montoPagado: number
  saldoPendiente: number
  estado: string
  stockAplicado: boolean
  verificado: boolean
  fechaRegistro: string
}

// ─── DETALLE ──────────────────────────────────────────────────
export interface DetalleCompraDTO {
  id: number
  numeroItem: number
  idProducto: number
  idUnidadMedida: number
  cantidad: number
  cantidadBase: number
  importe: number
  tipoIgv: string
  valorCompra: number
  impuesto: number
  precioUnitario: number
  gasto: number
  costoUnitario: number
  esRegalo: boolean
  codigoLote: string | null
  fechaVencimiento: string | null
  idProductoLote: number | null
  precioVenta: number | null
  porcentajeIncremento: number | null
}

export interface GastoCompraDTO {
  id: number
  idConcepto: number
  monto: number
  nota: string | null
}

export interface PagoCompraDTO {
  id: number
  idMovimientoFinanciero: number
  monto: number
}

export interface CompraDetalleDTO {
  id: number
  idProveedor: number
  tipoCompra: string
  fechaCompra: string
  idTipoDocumentoCompra: number
  numeroDocumento: string | null
  idMoneda: number
  tipoCambio: number
  idAlmacen: number
  guiasRemision: string | null
  fechaVencimiento: string | null
  observacion: string | null
  archivoAdjunto: string | null
  subtotal: number
  igv: number
  totalGastos: number
  total: number
  montoPagado: number
  saldoPendiente: number
  estado: string
  stockAplicado: boolean
  verificado: boolean
  fechaRegistro: string
  detalles: DetalleCompraDTO[]
  gastos: GastoCompraDTO[]
  pagos: PagoCompraDTO[]
}

// ─── REGISTRAR ────────────────────────────────────────────────
export interface RegistrarDetalleCompraDTO {
  numeroItem: number
  idProducto: number
  idUnidadMedida: number
  cantidad: number
  cantidadBase: number
  importe: number
  tipoIgv: string         // 'INCLUIDO' | 'ADICIONAL' | 'SIN_IGV'
  valorCompra: number
  impuesto: number
  precioUnitario: number
  gasto: number
  costoUnitario: number
  esRegalo: boolean
  codigoLote?: string | null
  fechaVencimiento?: string | null
  idProductoLote?: number | null
  precioVenta?: number | null
  porcentajeIncremento?: number | null
  preciosUnidad: []
}

export interface RegistrarCompraDTO {
  idProveedor: number
  tipoCompra: string       // 'CONTADO' | 'CREDITO'
  fechaCompra: string
  idTipoDocumentoCompra: number
  numeroDocumento?: string | null
  idMoneda: number
  tipoCambio: number
  idAlmacen: number
  guiasRemision?: string | null
  fechaVencimiento?: string | null
  observacion?: string | null
  subtotalManual?: number | null
  idOrdenCompra?: number | null
  idCompraOrigen?: number | null
  idUsuario?: number | null
  detalles: RegistrarDetalleCompraDTO[]
  gastos: []
}
