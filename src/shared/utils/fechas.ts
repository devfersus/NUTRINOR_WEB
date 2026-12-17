/**
 * Utilidades de fecha en hora local (Perú).
 * Evitan toISOString(), que convierte a UTC y desde las 7 p. m. da el día siguiente,
 * y new Date('2026-12-17'), que JavaScript toma como medianoche UTC (un día antes en Perú).
 */

const dos = (n: number) => String(n).padStart(2, '0')

/** Fecha local en formato yyyy-mm-dd. */
export function fechaISO(d: Date): string {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

/** Hoy en formato yyyy-mm-dd (hora local). */
export function hoyISO(): string {
  return fechaISO(new Date())
}

/** Hoy + n días en formato yyyy-mm-dd. */
export function sumarDiasISO(dias: number, desde?: string): string {
  const base = desde ? parseFecha(desde) : new Date()
  base.setDate(base.getDate() + dias)
  return fechaISO(base)
}

/** yyyy-mm-dd + hora local actual, sin zona: '2026-12-17T15:04:05'. */
export function fechaHoraLocalISO(fecha: string): string {
  const a = new Date()
  return `${fecha}T${dos(a.getHours())}:${dos(a.getMinutes())}:${dos(a.getSeconds())}`
}

/** Convierte lo que envía la API a Date sin correr el día: 'yyyy-mm-dd' se toma como fecha local. */
export function parseFecha(f: string | Date): Date {
  if (f instanceof Date) return f
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f)
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return new Date(f)
}
