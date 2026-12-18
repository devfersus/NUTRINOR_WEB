import { useRef, useState } from 'react'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined'

import { mensajeError } from '../api/errores'
import { descargarExcel, type HojaExcel } from '../utils/excel'
import { ErrorLectura, leerExcel, type FilaExcel } from '../utils/leerExcel'

/** Fila leída del Excel: los textos van tal cual, el servidor los interpreta. */
export type FilaImportada = { fila: number } & Record<string, string | number | undefined>

export interface ResultadoImportacion {
  guardados: number
  filas: { fila: number; descripcion: string | null; estado: 'NUEVO' | 'EXISTE' | 'ERROR'; mensaje: string | null }[]
}

export interface ColumnaImportar {
  /** Nombre del dato que espera el servidor. */
  campo: string
  titulo: string
  obligatoria?: boolean
  /** Otros títulos que se aceptan. */
  alias?: string[]
}

interface Props {
  /** Qué se carga, si no es lo mismo que `plural` (cuando cada fila es solo una parte del registro). */
  titulo?: string
  /** En minúscula: "producto", "productos". */
  singular: string
  plural: string
  columnas: ColumnaImportar[]
  /** Aclaración propia de la pantalla. */
  nota?: string
  /** Hojas de la plantilla con los valores que se pueden usar. */
  ayudas?: () => Promise<HojaExcel[]>
  /** soloValidar = true devuelve la vista previa sin guardar. */
  importar: (filas: FilaImportada[], soloValidar: boolean) => Promise<ResultadoImportacion>
  onCargado: () => void
}

const FILAS_VISIBLES = 200
const ORDEN = { ERROR: 0, EXISTE: 1, NUEVO: 2 }
const CHIP = {
  NUEVO: { label: 'Por cargar', color: 'success' },
  EXISTE: { label: 'Ya existe', color: 'default' },
  ERROR: { label: 'Con error', color: 'error' },
} as const

const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase()

/** Ubica la fila de títulos y convierte las demás en registros. */
function interpretar(filas: FilaExcel[], columnas: ColumnaImportar[]): FilaImportada[] {
  const posiciones = (f: FilaExcel) => {
    const titulos = f.celdas.map(normalizar)
    return columnas.map((c) => {
      const validos = [c.titulo, ...(c.alias ?? [])].map(normalizar)
      return titulos.findIndex((t) => validos.includes(t))
    })
  }
  const minimo = Math.min(2, columnas.length)
  const inicio = filas.slice(0, 10).findIndex((f) => posiciones(f).filter((p) => p >= 0).length >= minimo)
  if (inicio < 0) throw new ErrorLectura('No se encontraron los títulos de las columnas. Use la plantilla.')

  const posicion = posiciones(filas[inicio])
  const faltan = columnas.filter((c, i) => c.obligatoria && posicion[i] < 0).map((c) => c.titulo)
  if (faltan.length) throw new ErrorLectura(`Faltan columnas en el archivo: ${faltan.join(', ')}.`)

  const registros = filas.slice(inicio + 1).map((f) => {
    const r: FilaImportada = { fila: f.numero }
    columnas.forEach((c, i) => { r[c.campo] = f.celdas[posicion[i]] || undefined })
    return r
  }).filter((r) => columnas.some((c) => r[c.campo]))
  if (!registros.length) throw new ErrorLectura('El archivo no tiene datos debajo de los títulos.')
  return registros
}

/** Botón "Cargar Excel" con plantilla, revisión previa y resultado. Solo crea registros nuevos. */
export default function BotonImportarExcel({ singular, plural, titulo = plural, columnas, nota, ayudas, importar, onCargado }: Props) {
  const selector = useRef<HTMLInputElement>(null)
  const [abierto, setAbierto] = useState(false)
  const [archivo, setArchivo] = useState('')
  const [filas, setFilas] = useState<FilaImportada[]>([])
  const [revision, setRevision] = useState<ResultadoImportacion | null>(null)
  const [guardados, setGuardados] = useState<number | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function limpiar() {
    setArchivo(''); setFilas([]); setRevision(null); setGuardados(null); setError(null)
  }

  async function ejecutar(tarea: () => Promise<void>, porDefecto: string) {
    setOcupado(true)
    setError(null)
    try { await tarea() }
    catch (e) { setError(e instanceof ErrorLectura ? e.message : mensajeError(e, porDefecto)) }
    finally { setOcupado(false) }
  }

  const descargarPlantilla = () => ejecutar(async () => {
    const titulos = columnas.map((c) => c.titulo + (c.obligatoria ? ' *' : ''))
    const datos: HojaExcel = { nombre: 'Datos', titulos, tipos: titulos.map(() => undefined), filas: [] }
    descargarExcel(`Plantilla de ${titulo}`, [datos, ...(await ayudas?.() ?? [])])
  }, 'No se pudo generar la plantilla.')

  const revisar = (f: File) => {
    limpiar()
    return ejecutar(async () => {
      const leidas = interpretar(await leerExcel(f), columnas)
      setRevision(await importar(leidas, true))
      setFilas(leidas)
      setArchivo(f.name)
    }, 'No se pudo revisar el archivo.')
  }

  const guardar = () => ejecutar(async () => {
    const r = await importar(filas, false)
    setRevision(r)
    setGuardados(r.guardados)
    onCargado()
  }, 'No se pudo guardar. No se cargó ningún registro.')

  const cuenta = (estado: keyof typeof CHIP) => revision?.filas.filter((f) => f.estado === estado).length ?? 0
  const nuevos = cuenta('NUEVO')
  const ordenadas = [...(revision?.filas ?? [])].sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || a.fila - b.fila)
  const cantidad = (n: number) => `${n} ${n === 1 ? singular : plural}`

  return (
    <>
      <Button variant="outlined" startIcon={<FileUploadOutlinedIcon />} onClick={() => setAbierto(true)} sx={{ whiteSpace: 'nowrap' }}>
        Cargar Excel
      </Button>

      <Dialog open={abierto} onClose={() => { if (!ocupado) setAbierto(false) }} maxWidth="md" fullWidth
        TransitionProps={{ onExited: limpiar }}>
        <DialogTitle>Cargar {titulo} desde Excel</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Descargue la plantilla, complete una fila por {singular} y suba el archivo. Antes de guardar verá una revisión.
            Lo que ya existe no se modifica. {nota}
          </Typography>
          <Box display="flex" gap={1} flexWrap="wrap" alignItems="center" mb={2}>
            <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={descargarPlantilla} disabled={ocupado}>
              Descargar plantilla
            </Button>
            <Button variant="outlined" startIcon={<FileUploadOutlinedIcon />} onClick={() => selector.current?.click()} disabled={ocupado}>
              {archivo ? 'Elegir otro archivo' : 'Elegir archivo'}
            </Button>
            <input
              ref={selector} type="file" hidden accept=".xlsx" aria-label={`Archivo de ${titulo}`}
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''   // permite volver a elegir el mismo archivo corregido
                if (f) void revisar(f)
              }}
            />
            {ocupado && <CircularProgress size={22} />}
            <Typography variant="body2">{archivo}</Typography>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {guardados != null && (
            <Alert severity={guardados ? 'success' : 'info'} sx={{ mb: 2 }}>
              {guardados === 1 ? 'Se cargó' : 'Se cargaron'} {cantidad(guardados)}.
            </Alert>
          )}

          {revision && (
            <>
              <Box display="flex" gap={1} mb={1} flexWrap="wrap">
                <Chip size="small" color="success" label={guardados != null ? `Cargados: ${nuevos}` : `Por cargar: ${nuevos}`} />
                <Chip size="small" label={`Ya existen (se omiten): ${cuenta('EXISTE')}`} />
                <Chip size="small" color={cuenta('ERROR') ? 'error' : 'default'} label={`Con error (se omiten): ${cuenta('ERROR')}`} />
              </Box>
              <TableContainer sx={{ maxHeight: 360 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>Fila</TableCell>
                      <TableCell>Registro</TableCell>
                      <TableCell>Resultado</TableCell>
                      <TableCell>Detalle</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {ordenadas.slice(0, FILAS_VISIBLES).map((f) => (
                      <TableRow key={f.fila}>
                        <TableCell>{f.fila}</TableCell>
                        <TableCell>{f.descripcion ?? '—'}</TableCell>
                        <TableCell>
                          <Chip size="small" variant="outlined" color={CHIP[f.estado].color}
                            label={f.estado === 'NUEVO' && guardados != null ? 'Cargado' : CHIP[f.estado].label} />
                        </TableCell>
                        <TableCell>{f.mensaje}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              {ordenadas.length > FILAS_VISIBLES && (
                <Typography variant="caption" color="text.secondary">
                  Se muestran {FILAS_VISIBLES} de {ordenadas.length} filas, primero las que tienen errores.
                </Typography>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="outlined" onClick={() => setAbierto(false)} disabled={ocupado}>{guardados != null ? 'Cerrar' : 'Cancelar'}</Button>
          {guardados == null && (
            <Button variant="contained" onClick={guardar} disabled={ocupado || !nuevos}>Cargar {cantidad(nuevos)}</Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  )
}
