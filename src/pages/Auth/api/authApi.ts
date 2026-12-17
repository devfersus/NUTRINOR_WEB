import { authApi } from '../../../shared/api/nutrinorApi'

export interface LoginDTO {
  nombreUsuario: string
}

export interface LoginResponse {
  token: string
}

export async function loginAction(datos: LoginDTO): Promise<LoginResponse> {
  const res = await authApi.post<LoginResponse>('/login', datos)
  return res.data
}

export async function refreshAction(): Promise<LoginResponse> {
  const res = await authApi.post<LoginResponse>('/refresh')
  return res.data
}

export async function logoutAction(): Promise<void> {
  const token = localStorage.getItem('token')
  await authApi.post(
    '/logout',
    {},
    { headers: { Authorization: `Bearer ${token}` } },
  )
}
