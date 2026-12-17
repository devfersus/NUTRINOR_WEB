/**
 * Devuelve el mensaje que envió el servidor (ProblemDetails.detail / title)
 * o, si no hay, el texto por defecto de la pantalla.
 */
export function mensajeError(error: unknown, porDefecto: string): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data
  if (data && typeof data === 'object') {
    const pd = data as { detail?: string; title?: string; errors?: Record<string, string[]> }
    if (pd.errors) {
      const primero = Object.values(pd.errors).flat()[0]
      if (primero) return primero
    }
    if (pd.detail) return pd.detail
    if (pd.title) return pd.title
  }
  if (typeof data === 'string' && data.trim()) return data
  return porDefecto
}
