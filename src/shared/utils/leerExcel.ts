/**
 * Lee la primera hoja visible de un .xlsx en el navegador, sin librerías.
 * Cada celda vuelve como texto; las fechas no se interpretan (llegan como número de Excel).
 */

const MAXIMO_BYTES = 10 * 1024 * 1024

/** Error con un mensaje apto para mostrar al usuario. */
export class ErrorLectura extends Error {}

export interface FilaExcel { numero: number; celdas: string[] }

const NO_ES_EXCEL = 'El archivo no es un Excel válido. Guárdelo como "Libro de Excel (.xlsx)" y vuelva a intentarlo.'

/** Archivos del ZIP, descomprimidos solo cuando se piden. */
function abrirZip(datos: Uint8Array) {
  const v = new DataView(datos.buffer)
  let fin = datos.length - 22
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--
  if (fin < 0) throw new ErrorLectura(NO_ES_EXCEL)

  const entradas = new Map<string, { metodo: number; tamano: number; posicion: number }>()
  let p = v.getUint32(fin + 16, true)
  for (let i = v.getUint16(fin + 10, true); i > 0; i--) {
    const largoNombre = v.getUint16(p + 28, true)
    const nombre = new TextDecoder().decode(datos.subarray(p + 46, p + 46 + largoNombre))
    entradas.set(nombre, { metodo: v.getUint16(p + 10, true), tamano: v.getUint32(p + 20, true), posicion: v.getUint32(p + 42, true) })
    p += 46 + largoNombre + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
  }

  return async (ruta: string): Promise<Document | null> => {
    const e = entradas.get(ruta)
    if (!e) return null
    const inicio = e.posicion + 30 + v.getUint16(e.posicion + 26, true) + v.getUint16(e.posicion + 28, true)
    const bytes = datos.slice(inicio, inicio + e.tamano)
    const texto = e.metodo === 0
      ? new TextDecoder().decode(bytes)
      : await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
    return new DOMParser().parseFromString(texto, 'application/xml')
  }
}

const hijos = (n: Document | Element, etiqueta: string) => [...n.getElementsByTagNameNS('*', etiqueta)]

/** Une los tramos de texto, sin las guías fonéticas (rPh). */
const textoDe = (n: Element) =>
  hijos(n, 't').filter((t) => t.parentElement?.localName !== 'rPh').map((t) => t.textContent ?? '').join('')

/** "AB12" → 27 */
function indiceColumna(ref: string): number {
  let n = 0
  for (const c of ref.replace(/\d+$/, '')) n = n * 26 + c.charCodeAt(0) - 64
  return n - 1
}

export async function leerExcel(archivo: File): Promise<FilaExcel[]> {
  if (archivo.size > MAXIMO_BYTES) throw new ErrorLectura('El archivo supera los 10 MB.')
  try {
    const abrir = abrirZip(new Uint8Array(await archivo.arrayBuffer()))
    const [libro, relaciones, textos] = await Promise.all([
      abrir('xl/workbook.xml'), abrir('xl/_rels/workbook.xml.rels'), abrir('xl/sharedStrings.xml'),
    ])
    if (!libro || !relaciones) throw new ErrorLectura(NO_ES_EXCEL)

    const hoja = hijos(libro, 'sheet').find((h) => !h.getAttribute('state') || h.getAttribute('state') === 'visible')
    const idHoja = [...(hoja?.attributes ?? [])].find((a) => a.localName === 'id' && a.prefix)?.value
    const destino = hijos(relaciones, 'Relationship').find((r) => r.getAttribute('Id') === idHoja)?.getAttribute('Target')
    const xml = destino ? await abrir(destino.startsWith('/') ? destino.slice(1) : `xl/${destino}`) : null
    if (!xml) throw new ErrorLectura(NO_ES_EXCEL)

    const compartidos = textos ? hijos(textos, 'si').map(textoDe) : []
    return hijos(xml, 'row').map((fila, i) => {
      const celdas: string[] = []
      hijos(fila, 'c').forEach((c, j) => {
        const ref = c.getAttribute('r')
        const tipo = c.getAttribute('t')
        const valor = hijos(c, 'v')[0]?.textContent ?? ''
        let texto = valor
        if (tipo === 's') texto = compartidos[Number(valor)] ?? ''
        else if (tipo === 'inlineStr') texto = textoDe(c)
        // Los números sin notación científica: un código de barras debe llegar con todos sus dígitos
        else if ((!tipo || tipo === 'n') && valor !== '') texto = String(Number(valor))
        celdas[ref ? indiceColumna(ref) : j] = texto.trim()
      })
      return { numero: Number(fila.getAttribute('r')) || i + 1, celdas: Array.from(celdas, (t) => t ?? '') }
    })
  } catch (e) {
    throw e instanceof ErrorLectura ? e : new ErrorLectura(NO_ES_EXCEL)
  }
}
