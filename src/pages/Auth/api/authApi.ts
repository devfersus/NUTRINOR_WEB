import { authApi, cuentaApi } from '../../../shared/api/nutrinorApi'

export interface LoginDTO {
  nombreUsuario: string
  clave: string
  /** Solo al primer ingreso, cuando la contraseña es temporal. */
  claveNueva?: string
}

export interface LoginResponse {
  /** null cuando debeCambiarClave es true: falta elegir la contraseña nueva. */
  token: string | null
  debeCambiarClave: boolean
}

export async function loginAction(datos: LoginDTO): Promise<LoginResponse> {
  const res = await authApi.post<LoginResponse>('/login', datos)
  return res.data
}

export async function refreshAction(): Promise<LoginResponse> {
  const res = await authApi.post<LoginResponse>('/refresh')
  return res.data
}

/** Cambia la contraseña propia y deja guardada la sesión renovada. */
export async function cambiarClaveAction(claveActual: string, claveNueva: string): Promise<void> {
  const res = await cuentaApi.post<{ token: string }>('/clave', { claveActual, claveNueva })
  localStorage.setItem('token', res.data.token)
}

export async function logoutAction(): Promise<void> {
  const token = localStorage.getItem('token')
  await authApi.post(
    '/logout',
    {},
    { headers: { Authorization: `Bearer ${token}` } },
  )
}
