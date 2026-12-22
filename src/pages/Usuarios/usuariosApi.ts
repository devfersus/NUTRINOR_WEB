import { usuariosApi } from '../../shared/api/nutrinorApi'

export type Perfil = 'ADMINISTRADOR' | 'VENDEDOR'

export interface UsuarioDTO {
  id: number
  nombre: string
  nombreUsuario: string
  perfil: Perfil
  activo: boolean
  tieneClave: boolean
  claveTemporal: boolean
}

export const getUsuarios = async (): Promise<UsuarioDTO[]> => (await usuariosApi.get<UsuarioDTO[]>('')).data

export const crearUsuario = (datos: { nombre: string; nombreUsuario: string; perfil: Perfil; clave: string }) =>
  usuariosApi.post('', datos)

export const actualizarUsuario = (id: number, datos: { nombre: string; perfil: Perfil; activo: boolean }) =>
  usuariosApi.put(`/${id}`, datos)

export const asignarClave = (id: number, clave: string) => usuariosApi.post(`/${id}/clave`, { clave })
