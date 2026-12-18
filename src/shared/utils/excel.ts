/**
 * Genera archivos .xlsx en el navegador, sin librerías.
 * Un .xlsx es un ZIP con XML adentro: aquí se arma uno mínimo (sin compresión) con
 * encabezado fijo, filtros, anchos de columna y formatos de fecha y dinero.
 */
import { fechaISO, parseFecha } from './fechas'
import type { RespuestaPaginada } from '../types/pagination'

/** texto y numero se deducen del valor; fecha y fechaHora reciben lo que envía la API. */
export type TipoColumna = 'dinero' | 'fecha' | 'fechaHora'

export interface ColumnaExcel<T> {
  titulo: string
  valor: (fila: T) => string | number | null | undefined
  tipo?: TipoColumna
}

export interface HojaExcel {
  nombre: string
  titulos: string[]
  tipos: (TipoColumna | undefined)[]
  filas: (string | number | null | undefined)[][]
}

export function crearHoja<T>(nombre: string, columnas: ColumnaExcel<T>[], filas: T[]): HojaExcel {
  return {
    nombre,
    titulos: columnas.map((c) => c.titulo),
    tipos: columnas.map((c) => c.tipo),
    filas: filas.map((f) => columnas.map((c) => c.valor(f))),
  }
}

/** Estado de los registros que se activan y desactivan. */
export const textoActivo = (activo: boolean) => (activo ? 'Activo' : 'Inactivo')

// ─── CARGA DE TODAS LAS PÁGINAS ───────────────────────────────

export type CargarPagina<T> = (p: { pagina: number; tamanoPagina: number }) => Promise<RespuestaPaginada<T>>

// 100 es el máximo del backend. Si entre páginas hubo empates de orden (p. ej. kardex de una
// misma venta) puede faltar alguna fila: se repite con otros cortes y se completa.
const TAMANOS_PAGINA = [100, 90, 70]
const PAGINAS_A_LA_VEZ = 5

/** Trae todas las páginas de un listado, sin repetidos. `incompleto` avisa si aun así faltan registros. */
export async function cargarTodo<T>(cargar: CargarPagina<T>): Promise<{ filas: T[]; incompleto: boolean }> {
  const unicas = new Map<string, T>()
  const agregar = (r: RespuestaPaginada<T>) => r.items.forEach((f) => unicas.set(JSON.stringify(f), f))
  let total = 0

  for (const tamanoPagina of TAMANOS_PAGINA) {
    const primera = await cargar({ pagina: 1, tamanoPagina })
    agregar(primera)
    total = primera.total
    for (let desde = 2; desde <= primera.totalPaginas; desde += PAGINAS_A_LA_VEZ) {
      const cuantas = Math.min(PAGINAS_A_LA_VEZ, primera.totalPaginas - desde + 1)
      const grupo = await Promise.all(
        Array.from({ length: cuantas }, (_, i) => cargar({ pagina: desde + i, tamanoPagina })),
      )
      grupo.forEach(agregar)
    }
    if (unicas.size >= total) break
  }
  return { filas: [...unicas.values()], incompleto: unicas.size < total }
}

// ─── XML ──────────────────────────────────────────────────────

const CABECERA_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const NS_PAQUETE = 'http://schemas.openxmlformats.org/package/2006'

// Posición de cada estilo en <cellXfs> de ESTILOS
const ESTILO_TITULO = 1
const ESTILO: Record<TipoColumna, number> = { fecha: 2, fechaHora: 3, dinero: 4 }

const ESTILOS = `${CABECERA_XML}<styleSheet xmlns="${NS}">`
  + '<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy\\ hh:mm"/></numFmts>'
  + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>'
  + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF2E7D32"/><bgColor indexed="64"/></patternFill></fill></fills>'
  + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
  + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
  + '<cellXfs count="5">'
  + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
  + '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
  + '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
  + '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
  + '</cellXfs></styleSheet>'

function escapar(t: string): string {
  return t
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '') // no permitidos en XML
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** 0 → A, 26 → AA */
function letraColumna(i: number): string {
  return (i >= 26 ? letraColumna(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26))
}

/** Fecha local como número de Excel: días desde el 30/12/1899. */
function serialExcel(valor: string, conHora: boolean): number | null {
  const d = parseFecha(valor)
  if (Number.isNaN(d.getTime())) return null
  const hora = conHora ? [d.getHours(), d.getMinutes(), d.getSeconds()] : [0, 0, 0]
  return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), hora[0], hora[1], hora[2]) - Date.UTC(1899, 11, 30)) / 86400000
}

function celda(ref: string, valor: string | number | null | undefined, tipo?: TipoColumna): string {
  if (valor == null || valor === '') return ''
  if (typeof valor === 'string' && (tipo === 'fecha' || tipo === 'fechaHora')) {
    const serial = serialExcel(valor, tipo === 'fechaHora')
    if (serial != null) return `<c r="${ref}" s="${ESTILO[tipo]}"><v>${serial}</v></c>`
  }
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return `<c r="${ref}"${tipo ? ` s="${ESTILO[tipo]}"` : ''}><v>${valor}</v></c>`
  }
  // Texto en línea: los documentos conservan sus ceros y nada se interpreta como fórmula
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapar(String(valor))}</t></is></c>`
}

function xmlHoja(h: HojaExcel): string {
  const anchos = h.titulos.map((t, i) => {
    const minimo = h.tipos[i] === 'fechaHora' ? 17 : 12
    const mayor = h.filas.reduce((m, f) => (h.tipos[i] ? m : Math.max(m, String(f[i] ?? '').length)), t.length + 3)
    return Math.min(60, Math.max(minimo, mayor + 2))
  })
  const titulos = h.titulos.map((t, i) =>
    `<c r="${letraColumna(i)}1" s="${ESTILO_TITULO}" t="inlineStr"><is><t>${escapar(t)}</t></is></c>`).join('')
  const filas = h.filas.map((f, n) =>
    `<row r="${n + 2}">${f.map((v, i) => celda(`${letraColumna(i)}${n + 2}`, v, h.tipos[i])).join('')}</row>`).join('')

  return `${CABECERA_XML}<worksheet xmlns="${NS}">`
    + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    + `<cols>${anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData><row r="1">${titulos}</row>${filas}</sheetData>`
    + `<autoFilter ref="A1:${letraColumna(h.titulos.length - 1)}${h.filas.length + 1}"/></worksheet>`
}

// ─── ZIP (sin compresión) ─────────────────────────────────────

const TABLA_CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(datos: Uint8Array): number {
  let c = 0xffffffff
  for (const b of datos) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function zip(archivos: [ruta: string, contenido: string][]): Blob {
  const utf8 = new TextEncoder()
  const partes: Uint8Array[] = []
  const indice: Uint8Array[] = []
  let posicion = 0

  for (const [ruta, contenido] of archivos) {
    const nombre = utf8.encode(ruta)
    const datos = utf8.encode(contenido)
    // Campos comunes a la cabecera local y a la del índice (desde "versión necesaria")
    const comun = new DataView(new ArrayBuffer(26))
    comun.setUint16(0, 20, true)
    comun.setUint16(2, 0x0800, true)  // nombres en UTF-8
    comun.setUint16(8, 0x21, true)    // fecha fija: 01/01/1980
    comun.setUint32(10, crc32(datos), true)
    comun.setUint32(14, datos.length, true)
    comun.setUint32(18, datos.length, true)
    comun.setUint16(22, nombre.length, true)

    const local = new Uint8Array(30 + nombre.length)
    local.set([0x50, 0x4b, 3, 4])
    local.set(new Uint8Array(comun.buffer), 4)
    local.set(nombre, 30)

    const central = new Uint8Array(46 + nombre.length)
    central.set([0x50, 0x4b, 1, 2, 20, 0])
    central.set(new Uint8Array(comun.buffer), 6)
    new DataView(central.buffer).setUint32(42, posicion, true)
    central.set(nombre, 46)

    partes.push(local, datos)
    indice.push(central)
    posicion += local.length + datos.length
  }

  const fin = new DataView(new ArrayBuffer(22))
  fin.setUint32(0, 0x06054b50, true)
  fin.setUint16(8, archivos.length, true)
  fin.setUint16(10, archivos.length, true)
  fin.setUint32(12, indice.reduce((s, c) => s + c.length, 0), true)
  fin.setUint32(16, posicion, true)

  return new Blob([...partes, ...indice, fin.buffer as ArrayBuffer] as BlobPart[], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

export function crearExcel(hojas: HojaExcel[]): Blob {
  const nombres = hojas.map((h) => escapar(h.nombre.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31)))
  const numeros = hojas.map((_, i) => i + 1)
  const tipoHoja = 'application/vnd.openxmlformats-officedocument.spreadsheetml'

  return zip([
    ['[Content_Types].xml', `${CABECERA_XML}<Types xmlns="${NS_PAQUETE}/content-types">`
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + `<Override PartName="/xl/workbook.xml" ContentType="${tipoHoja}.sheet.main+xml"/>`
      + `<Override PartName="/xl/styles.xml" ContentType="${tipoHoja}.styles+xml"/>`
      + numeros.map((n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${tipoHoja}.worksheet+xml"/>`).join('')
      + '</Types>'],
    ['_rels/.rels', `${CABECERA_XML}<Relationships xmlns="${NS_PAQUETE}/relationships">`
      + `<Relationship Id="rId1" Type="${NS_REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${CABECERA_XML}<workbook xmlns="${NS}" xmlns:r="${NS_REL}"><sheets>`
      + nombres.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')
      + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', `${CABECERA_XML}<Relationships xmlns="${NS_PAQUETE}/relationships">`
      + numeros.map((n) => `<Relationship Id="rId${n}" Type="${NS_REL}/worksheet" Target="worksheets/sheet${n}.xml"/>`).join('')
      + `<Relationship Id="rId${hojas.length + 1}" Type="${NS_REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', ESTILOS],
    ...hojas.map((h, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, xmlHoja(h)]),
  ])
}

/** Descarga el libro como "NutriNor - {nombre} - aaaa-mm-dd.xlsx". */
export function descargarExcel(nombre: string, hojas: HojaExcel[]) {
  const url = URL.createObjectURL(crearExcel(hojas))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `NutriNor - ${nombre} - ${fechaISO(new Date())}.xlsx`
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
