import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

/**
 * Crea una instancia de Axios para un módulo específico.
 * Agrega automáticamente el token Bearer en cada request.
 * Redirige al login si recibe un 401.
 */
export function createApi(path: string) {
  const instance = axios.create({
    baseURL: `${API_BASE}${path}`,
    headers: {
      'Content-Type': 'application/json',
    },
    withCredentials: true, // Necesario para las cookies HttpOnly (refresh token)
  })

  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem('token') ?? ''
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  })

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config as (typeof error.config & { _reintentado?: boolean }) | undefined
      if (error.response?.status === 401 && original && !original._reintentado) {
        // El token venció: se pide uno nuevo con el refresh token (cookie) y se reintenta una vez.
        original._reintentado = true
        try {
          const token = await refrescarToken()
          original.headers['Authorization'] = `Bearer ${token}`
          return instance(original)
        } catch {
          localStorage.removeItem('token')
          window.location.replace('/login')
        }
      }
      return Promise.reject(error)
    },
  )

  return instance
}

/** Una sola renovación a la vez aunque fallen varias peticiones juntas. */
let refrescando: Promise<string> | null = null
function refrescarToken(): Promise<string> {
  refrescando ??= authApi
    .post<{ token: string }>('/refresh')
    .then((r) => {
      localStorage.setItem('token', r.data.token)
      return r.data.token
    })
    .finally(() => { refrescando = null })
  return refrescando
}

/** Instancia para Auth (sin token) */
export const authApi = axios.create({
  baseURL: `${API_BASE}/api/auth`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

/** Instancias por módulo */
export const contactosApi = createApi('/api/contactos')
export const inventarioApi = createApi('/api/inventario')
export const almacenApi = createApi('/api/almacen')
export const ventasApi = createApi('/api/ventas')
export const comprasApi = createApi('/api/compras')
export const cajaApi = createApi('/api/caja')
export const bancosApi = createApi('/api/bancos')
export const produccionApi = createApi('/api/produccion')
export const reportesApi = createApi('/api/reportes')
export const usuariosApi = createApi('/api/usuarios')
export const actividadApi = createApi('/api/actividad')
/** Datos de la propia cuenta: necesita sesión, a diferencia de authApi. */
export const cuentaApi = createApi('/api/auth')
