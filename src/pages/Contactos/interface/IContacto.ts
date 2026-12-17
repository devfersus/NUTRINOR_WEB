// ─── CLIENTES ───────────────────────────────────────────────
export interface ClienteListadoDTO {
  id: number
  nombreCompleto: string
  numeroDocumento: string | null
  tipoCliente: string
  correo: string | null
  telefono: string | null
  activo: boolean
}

export interface ClienteDetalleDTO {
  id: number
  nombreCompleto: string
  idTipoDocumento: number
  numeroDocumento: string | null
  tipoCliente: string
  correo: string | null
  telefono: string | null
  direccion: string | null
  referencia: string | null
  ubigeo: string | null
  estadoCivil: number | null
  sexo: string | null
  fechaNacimiento: string | null
  encargado: string | null
  idCategoriaCliente: number | null
  idSubcategoriaCliente: number | null
  lineaCredito: number | null
  activo: boolean
  fechaRegistro: string
}

export interface RegistrarClienteDTO {
  nombreCompleto: string
  idTipoDocumento: number
  numeroDocumento: string
  tipoCliente: string
  correo?: string
  telefono?: string
  direccion?: string
  referencia?: string
  ubigeo?: string
  idCategoriaCliente?: number
  lineaCredito?: number
}

// ─── EMPLEADOS ──────────────────────────────────────────────
export interface EmpleadoListadoDTO {
  id: number
  nombreCompleto: string
  numeroDocumento: string | null
  correo: string | null
  telefono: string | null
  idRol: number
  activo: boolean
}

export interface EmpleadoDetalleDTO {
  id: number
  nombres: string
  apellidos: string | null
  nombreCompleto: string
  numeroDocumento: string | null
  direccion: string | null
  correo: string | null
  telefono: string | null
  idRol: number
  fechaNacimiento: string | null
  sexo: string | null
  activo: boolean
  fechaRegistro: string
}

export interface RegistrarEmpleadoDTO {
  nombres: string
  apellidos?: string
  numeroDocumento?: string
  direccion?: string
  correo?: string
  telefono?: string
  idRol: number
  fechaNacimiento?: string
  sexo?: string
}

// ─── PROVEEDORES ─────────────────────────────────────────────
export interface ProveedorListadoDTO {
  id: number
  razonSocial: string
  numeroDocumento: string | null
  telefono: string | null
  correo: string | null
  activo: boolean
}

export interface ProveedorDetalleDTO {
  id: number
  razonSocial: string
  idTipoDocumento: number
  numeroDocumento: string | null
  direccion: string | null
  telefono: string | null
  correo: string | null
  idCategoriaProveedor: number | null
  activo: boolean
  fechaRegistro: string
}

export interface RegistrarProveedorDTO {
  razonSocial: string
  idTipoDocumento: number
  numeroDocumento: string
  correo?: string
  telefono?: string
  direccion?: string
  referencia?: string
  ubigeo?: string
  idCategoriaProveedor?: number
}

// ─── CATÁLOGOS ────────────────────────────────────────────────
export interface TipoDocumentoDTO {
  id: number
  nombre: string
  codigoSunat: string
  activo: boolean
}

export interface CategoriaClienteDTO {
  id: number
  nombre: string
  idPadre: number | null
  activo: boolean
}

export interface CategoriaProveedorDTO {
  id: number
  nombre: string
  activo: boolean
}

export interface RolDTO {
  id: number
  nombre: string
  activo: boolean
}
