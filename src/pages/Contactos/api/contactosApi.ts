import { contactosApi } from '../../../shared/api/nutrinorApi'
import type { RespuestaPaginada, FiltroPaginado } from '../../../shared/types/pagination'
import type {
  ClienteListadoDTO, ClienteDetalleDTO, RegistrarClienteDTO,
  EmpleadoListadoDTO, EmpleadoDetalleDTO, RegistrarEmpleadoDTO,
  ProveedorListadoDTO, ProveedorDetalleDTO, RegistrarProveedorDTO,
  TipoDocumentoDTO, CategoriaClienteDTO, CategoriaProveedorDTO, RolDTO,
} from '../interface/IContacto'

// ─── CLIENTES ───────────────────────────────────────────────
export const getClientes = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<ClienteListadoDTO>> => {
  const res = await contactosApi.get<RespuestaPaginada<ClienteListadoDTO>>('/clientes', { params: filtro })
  return res.data
}

export const getClienteDetalle = async (id: number): Promise<ClienteDetalleDTO> => {
  const res = await contactosApi.get<ClienteDetalleDTO>(`/clientes/${id}`)
  return res.data
}

export const registrarCliente = async (datos: RegistrarClienteDTO): Promise<number> => {
  const res = await contactosApi.post<number>('/clientes', datos)
  return res.data
}

export const actualizarCliente = async (id: number, datos: RegistrarClienteDTO): Promise<void> => {
  await contactosApi.put(`/clientes/${id}`, datos)
}

export const eliminarCliente = async (id: number): Promise<void> => {
  await contactosApi.delete(`/clientes/${id}`)
}

export const restaurarCliente = async (id: number): Promise<void> => {
  await contactosApi.patch(`/clientes/${id}/restaurar`)
}

export const getClientesActivos = async (): Promise<ClienteListadoDTO[]> => {
  const res = await contactosApi.get<ClienteListadoDTO[]>('/clientes/activos')
  return res.data
}

// ─── EMPLEADOS ──────────────────────────────────────────────
export const getEmpleados = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<EmpleadoListadoDTO>> => {
  const res = await contactosApi.get<RespuestaPaginada<EmpleadoListadoDTO>>('/empleados', { params: filtro })
  return res.data
}

export const getEmpleadoDetalle = async (id: number): Promise<EmpleadoDetalleDTO> => {
  const res = await contactosApi.get<EmpleadoDetalleDTO>(`/empleados/${id}`)
  return res.data
}

export const registrarEmpleado = async (datos: RegistrarEmpleadoDTO): Promise<number> => {
  const res = await contactosApi.post<number>('/empleados', datos)
  return res.data
}

export const actualizarEmpleado = async (id: number, datos: RegistrarEmpleadoDTO): Promise<void> => {
  await contactosApi.put(`/empleados/${id}`, datos)
}

export const eliminarEmpleado = async (id: number): Promise<void> => {
  await contactosApi.delete(`/empleados/${id}`)
}

export const getEmpleadosActivos = async (): Promise<EmpleadoListadoDTO[]> => {
  const res = await contactosApi.get<EmpleadoListadoDTO[]>('/empleados/activos')
  return res.data
}

// ─── PROVEEDORES ─────────────────────────────────────────────
export const getProveedores = async (filtro?: FiltroPaginado): Promise<RespuestaPaginada<ProveedorListadoDTO>> => {
  const res = await contactosApi.get<RespuestaPaginada<ProveedorListadoDTO>>('/proveedores', { params: filtro })
  return res.data
}

export const getProveedorDetalle = async (id: number): Promise<ProveedorDetalleDTO> => {
  const res = await contactosApi.get<ProveedorDetalleDTO>(`/proveedores/${id}`)
  return res.data
}

export const registrarProveedor = async (datos: RegistrarProveedorDTO): Promise<number> => {
  const res = await contactosApi.post<number>('/proveedores', datos)
  return res.data
}

export const actualizarProveedor = async (id: number, datos: RegistrarProveedorDTO): Promise<void> => {
  await contactosApi.put(`/proveedores/${id}`, datos)
}

export const eliminarProveedor = async (id: number): Promise<void> => {
  await contactosApi.delete(`/proveedores/${id}`)
}

export const getProveedoresActivos = async (): Promise<ProveedorListadoDTO[]> => {
  const res = await contactosApi.get<ProveedorListadoDTO[]>('/proveedores/activos')
  return res.data
}

// ─── CATÁLOGOS ────────────────────────────────────────────────
export const getTiposDocumento = async (): Promise<TipoDocumentoDTO[]> => {
  const res = await contactosApi.get<TipoDocumentoDTO[]>('/catalogos/tipos-documento', { params: { soloActivos: true } })
  return res.data
}

export const getCategoriasCliente = async (): Promise<CategoriaClienteDTO[]> => {
  const res = await contactosApi.get<CategoriaClienteDTO[]>('/catalogos/categorias-cliente')
  return res.data
}

export const crearCategoriaCliente = async (datos: { nombre: string; idPadre?: number | null }): Promise<number> => {
  const res = await contactosApi.post<{ id: number }>('/catalogos/categorias-cliente', datos)
  return res.data.id
}

export const actualizarCategoriaCliente = async (id: number, datos: { nombre: string; idPadre?: number | null; activo: boolean }): Promise<void> => {
  await contactosApi.put(`/catalogos/categorias-cliente/${id}`, datos)
}

export const getCategoriasProveedor = async (): Promise<CategoriaProveedorDTO[]> => {
  const res = await contactosApi.get<CategoriaProveedorDTO[]>('/catalogos/categorias-proveedor')
  return res.data
}

export const crearCategoriaProveedor = async (datos: { nombre: string }): Promise<number> => {
  const res = await contactosApi.post<{ id: number }>('/catalogos/categorias-proveedor', datos)
  return res.data.id
}

export const actualizarCategoriaProveedor = async (id: number, datos: { nombre: string; activo: boolean }): Promise<void> => {
  await contactosApi.put(`/catalogos/categorias-proveedor/${id}`, datos)
}

export const getRoles = async (): Promise<RolDTO[]> => {
  const res = await contactosApi.get<RolDTO[]>('/catalogos/roles')
  return res.data
}

export const crearRol = async (datos: { nombre: string }): Promise<number> => {
  const res = await contactosApi.post<{ id: number }>('/catalogos/roles', datos)
  return res.data.id
}

export const actualizarRol = async (id: number, datos: { nombre: string; activo: boolean }): Promise<void> => {
  await contactosApi.put(`/catalogos/roles/${id}`, datos)
}

export const restaurarProveedor = async (id: number): Promise<void> => {
  await contactosApi.patch(`/proveedores/${id}/restaurar`)
}

export const restaurarEmpleado = async (id: number): Promise<void> => {
  await contactosApi.patch(`/empleados/${id}/restaurar`)
}
