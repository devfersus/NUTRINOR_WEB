import { useEffect, useRef, useState } from 'react'
import { Alert, Button, CircularProgress, Snackbar } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'

import { mensajeError } from '../api/errores'
import { cargarTodo, crearHoja, descargarExcel, type CargarPagina, type ColumnaExcel, type HojaExcel } from '../utils/excel'

interface AvisoExcel { tipo: 'info' | 'warning' | 'error'; texto: string }

interface PropsLibro {
  nombre: string
  /** Hojas del libro; se pide al hacer clic. */
  hojas: () => HojaExcel[] | Promise<HojaExcel[]>
  disabled?: boolean
}

/** Botón que descarga un libro de una o varias hojas. */
export function BotonLibroExcel({ nombre, hojas, disabled }: PropsLibro) {
  const [descargando, setDescargando] = useState(false)
  const [aviso, setAviso] = useState<AvisoExcel | null>(null)

  async function handleClick() {
    setDescargando(true)
    setAviso(null)
    try {
      const libro = await hojas()
      if (libro.every((h) => h.filas.length === 0)) setAviso({ tipo: 'info', texto: 'No hay datos para descargar.' })
      else descargarExcel(nombre, libro)
    } catch (e) {
      const propio = e instanceof ErrorExcel ? e.message : 'No se pudo generar el Excel.'
      setAviso({ tipo: 'error', texto: mensajeError(e, propio) })
    } finally {
      setDescargando(false)
    }
  }

  return (
    <>
      <Button
        variant="outlined" color="success" onClick={handleClick} disabled={disabled || descargando}
        startIcon={descargando ? <CircularProgress size={18} color="inherit" /> : <FileDownloadOutlinedIcon />}
      >
        {descargando ? 'Generando…' : 'Excel'}
      </Button>
      <Snackbar open={!!aviso} autoHideDuration={6000} onClose={() => setAviso(null)}>
        {aviso ? <Alert severity={aviso.tipo} onClose={() => setAviso(null)}>{aviso.texto}</Alert> : undefined}
      </Snackbar>
    </>
  )
}

class ErrorExcel extends Error {}

interface Props<T> {
  nombre: string
  columnas: ColumnaExcel<T>[]
  /** Filas ya cargadas, o la función que trae cada página con los filtros de la pantalla. */
  filas: T[] | CargarPagina<T>
}

/** Botón "Excel" de un listado: descarga todos los registros del filtro actual, no solo la página visible. */
export default function BotonExcel<T>({ nombre, columnas, filas }: Props<T>) {
  // Los nombres (cliente, producto…) pueden terminar de cargar durante la descarga: se usan las últimas columnas
  const ultimas = useRef(columnas)
  useEffect(() => { ultimas.current = columnas })

  async function hojas() {
    if (Array.isArray(filas)) return [crearHoja(nombre, ultimas.current, filas)]
    const { filas: todas, incompleto } = await cargarTodo(filas)
    if (incompleto) throw new ErrorExcel('El listado cambió durante la descarga. Vuelva a intentarlo.')
    return [crearHoja(nombre, ultimas.current, todas)]
  }

  return <BotonLibroExcel nombre={nombre} hojas={hojas} />
}
