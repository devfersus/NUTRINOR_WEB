const SIN_SERVIDOR = 'El servidor no está disponible en este momento. Espera un minuto y vuelve a intentarlo.'

/**
 * Devuelve el mensaje que envió el servidor (ProblemDetails.detail / title)
 * o, si no hay, el texto por defecto de la pantalla.
 */
export function mensajeError(error: unknown, porDefecto: string): string {
  const { response, isAxiosError } = (error ?? {}) as {
    response?: { status?: number; data?: unknown }
    isAxiosError?: boolean
  }
  const data = response?.data
  // Sin respuesta, o con la página de error del hosting: el servidor está caído o arrancando
  if (isAxiosError && !response) return SIN_SERVIDOR
  if ([502, 503, 504].includes(response?.status ?? 0)) return SIN_SERVIDOR
  if (data && typeof data === 'object') {
    const pd = data as { detail?: string; title?: string; errors?: Record<string, string[]> }
    if (pd.errors) {
      const primero = Object.values(pd.errors).flat()[0]
      if (primero) return primero
    }
    if (pd.detail) return pd.detail
    if (pd.title) return pd.title
  }
  if (typeof data === 'string' && data.trim() && !data.trimStart().startsWith('<')) return data
  return porDefecto
}
