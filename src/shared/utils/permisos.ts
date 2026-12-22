/**
 * Acceso a pantallas según el perfil del usuario (viene en el token).
 * Esto solo decide qué se muestra: el backend rechaza igual lo que no corresponde.
 */

/** Pantallas del perfil VENDEDOR: su caja, ventas y traslados entre almacenes. */
const RUTAS_VENDEDOR = ['/ventas', '/ventas/nueva', '/caja', '/almacen/solicitudes-traslado']

function datosToken(): { perfil?: string; name?: string; nombre_usuario?: string } {
  const cuerpo = localStorage.getItem('token')?.split('.')[1]
  if (!cuerpo) return {}
  try {
    const bytes = Uint8Array.from(atob(cuerpo.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return {}
  }
}

export function esAdministrador() {
  return datosToken().perfil === 'ADMINISTRADOR'
}

export function nombreSesion() {
  return datosToken().name ?? ''
}

export function esUsuarioActual(nombreUsuario: string) {
  return datosToken().nombre_usuario === nombreUsuario
}

export function puedeVer(ruta: string) {
  return esAdministrador() || RUTAS_VENDEDOR.includes(ruta.replace(/\/+$/, ''))
}

export function rutaInicial() {
  return esAdministrador() ? '/contactos/clientes' : '/ventas'
}
