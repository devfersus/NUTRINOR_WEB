export interface RespuestaPaginada<T> {
  items: T[]
  pagina: number
  tamanoPagina: number
  total: number
  totalPaginas: number
  haySiguiente: boolean
  hayAnterior: boolean
}

export interface FiltroPaginado {
  pagina?: number
  tamanoPagina?: number
  busqueda?: string
  ordenarPor?: string
  descendente?: boolean
}
