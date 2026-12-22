import { Fragment, useEffect, useState } from 'react'
import {
  Alert, Box, Chip, Collapse, IconButton, MenuItem, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import ExpandLess from '@mui/icons-material/ExpandLess'
import ExpandMore from '@mui/icons-material/ExpandMore'

import PageHeader from '../../shared/components/PageHeader'
import BuscadorTabla from '../../shared/components/BuscadorTabla'
import ListSkeleton from '../../shared/components/ListSkeleton'
import PaginacionTabla from '../../shared/components/PaginacionTabla'
import { BotonLibroExcel } from '../../shared/components/BotonExcel'
import { mensajeError } from '../../shared/api/errores'
import { hoyISO } from '../../shared/utils/fechas'
import { cargarTodo, crearHoja } from '../../shared/utils/excel'
import type { RespuestaPaginada } from '../../shared/types/pagination'
import { getUsuarios, type UsuarioDTO } from '../Usuarios/usuariosApi'
import { getActividad, type Accion, type ActividadDTO, type CambioCampoDTO, type CambioRegistroDTO } from './api/actividadApi'

const ACCIONES: Record<Accion, { texto: string; color: 'success' | 'info' | 'error' | 'default' | 'warning' }> = {
  CREO: { texto: 'Agregó', color: 'success' },
  MODIFICO: { texto: 'Modificó', color: 'info' },
  ELIMINO: { texto: 'Eliminó', color: 'error' },
  INGRESO: { texto: 'Ingresó', color: 'default' },
  SALIDA: { texto: 'Salió', color: 'default' },
  INGRESO_FALLIDO: { texto: 'Contraseña incorrecta', color: 'warning' },
}

const TAMANO_PAGINA = 20

interface LineaExcel { a: ActividadDTO; r?: CambioRegistroDTO; c?: CambioCampoDTO }

function formatFechaHora(f: string) {
  return new Date(f).toLocaleString('es-PE', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function nombreRegistro(a: ActividadDTO) {
  return a.otros > 0 ? `${a.referencia ?? ''} y ${a.otros} más` : a.referencia ?? ''
}

/** Lo que cambió en el registro principal, en una línea. */
function resumen(a: ActividadDTO) {
  if (a.accion !== 'MODIFICO') return ''
  const campos = a.cambios[0]?.campos ?? []
  const texto = campos.slice(0, 2).map((c) => `${c.campo}: ${c.antes ?? '—'} → ${c.despues ?? '—'}`).join(' · ')
  return campos.length > 2 ? `${texto} · y ${campos.length - 2} más` : texto
}

function Detalle({ cambio }: { cambio: CambioRegistroDTO }) {
  return (
    <Box mb={2}>
      <Typography variant="body2" fontWeight={600} mb={0.5}>
        {ACCIONES[cambio.accion].texto}: {cambio.registro}{cambio.referencia && ` — ${cambio.referencia}`}
      </Typography>
      {cambio.campos.length > 0 && (
        <Table size="small" sx={{ maxWidth: 800, tableLayout: 'fixed', '& td, & th': { overflowWrap: 'anywhere' } }}>
          <TableHead>
            <TableRow>
              <TableCell>Dato</TableCell>
              {cambio.accion !== 'CREO' && <TableCell>Antes</TableCell>}
              <TableCell>{cambio.accion === 'CREO' ? 'Valor' : 'Después'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {cambio.campos.map((c) => (
              <TableRow key={c.campo}>
                <TableCell>{c.campo}</TableCell>
                {cambio.accion !== 'CREO' && <TableCell>{c.antes ?? '—'}</TableCell>}
                <TableCell>{c.despues ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Box>
  )
}

export default function ActividadPage() {
  const [desde, setDesde] = useState(hoyISO)
  const [hasta, setHasta] = useState(hoyISO)
  const [idUsuario, setIdUsuario] = useState('')
  const [accion, setAccion] = useState<Accion | ''>('')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)

  const [usuarios, setUsuarios] = useState<UsuarioDTO[]>([])
  const [data, setData] = useState<RespuestaPaginada<ActividadDTO> | null>(null)
  const [abierta, setAbierta] = useState<number | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getUsuarios().then(setUsuarios).catch(() => { /* sin la lista solo falta ese filtro */ })
  }, [])

  const filtros = {
    desde, hasta, busqueda: busqueda || undefined,
    idUsuario: idUsuario ? Number(idUsuario) : undefined, accion: accion || undefined,
  }

  useEffect(() => {
    let vivo = true   // si se cambia el filtro rápido, solo vale la última respuesta
    setCargando(true)
    setError(null)
    getActividad({
      desde, hasta, busqueda: busqueda || undefined, idUsuario: idUsuario ? Number(idUsuario) : undefined,
      accion: accion || undefined, pagina, tamanoPagina: TAMANO_PAGINA,
    })
      .then((r) => { if (vivo) { setData(r); setAbierta(null) } })
      .catch((e) => { if (vivo) { setData(null); setError(mensajeError(e, 'No se pudo cargar la actividad.')) } })
      .finally(() => { if (vivo) setCargando(false) })
    return () => { vivo = false }
  }, [desde, hasta, busqueda, idUsuario, accion, pagina])

  /** Cambiar un filtro vuelve a la primera página. */
  function filtrar(aplicar: () => void) {
    aplicar()
    setPagina(1)
  }

  /** Una fila por dato, para poder filtrar en Excel. */
  async function hojasExcel() {
    const { filas } = await cargarTodo((p) => getActividad({ ...filtros, ...p }))
    const lineas: LineaExcel[] = filas.flatMap((a): LineaExcel[] => {
      if (a.cambios.length === 0) return [{ a }]
      return a.cambios.flatMap((r): LineaExcel[] => (r.campos.length ? r.campos.map((c) => ({ a, r, c })) : [{ a, r }]))
    })
    return [crearHoja('Actividad de usuarios', [
      { titulo: 'Fecha y hora', valor: (l) => l.a.fecha, tipo: 'fechaHora' },
      { titulo: 'Usuario', valor: (l) => l.a.usuario },
      { titulo: 'Acción', valor: (l) => ACCIONES[l.r?.accion ?? l.a.accion].texto },
      { titulo: 'Registro', valor: (l) => l.r?.registro ?? l.a.registro },
      { titulo: 'Identificación', valor: (l) => l.r?.referencia ?? l.a.referencia },
      { titulo: 'Dato', valor: (l) => l.c?.campo },
      { titulo: 'Antes', valor: (l) => l.c?.antes },
      { titulo: 'Después', valor: (l) => l.c?.despues },
    ], lineas)]
  }

  const items = data?.items ?? []

  return (
    <Box>
      <PageHeader
        titulo="Actividad de usuarios"
        subtitulo="Quién hizo cada cambio, a qué hora y qué datos cambió"
        accionExtra={<BotonLibroExcel nombre={`Actividad ${desde} a ${hasta}`} hojas={hojasExcel} disabled={!data?.total} />}
      />

      <Paper sx={{ p: 2, mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          type="date" size="small" label="Desde" value={desde} InputLabelProps={{ shrink: true }}
          onChange={(e) => { if (e.target.value) filtrar(() => setDesde(e.target.value)) }}
        />
        <TextField
          type="date" size="small" label="Hasta" value={hasta} InputLabelProps={{ shrink: true }}
          onChange={(e) => { if (e.target.value) filtrar(() => setHasta(e.target.value)) }}
        />
        <TextField
          select size="small" label="Usuario" value={idUsuario} sx={{ minWidth: 190 }}
          onChange={(e) => filtrar(() => setIdUsuario(e.target.value))}
        >
          <MenuItem value="">Todos</MenuItem>
          {usuarios.map((u) => <MenuItem key={u.id} value={String(u.id)}>{u.nombre}</MenuItem>)}
        </TextField>
        <TextField
          select size="small" label="Acción" value={accion} sx={{ minWidth: 190 }}
          onChange={(e) => filtrar(() => setAccion(e.target.value as Accion | ''))}
        >
          <MenuItem value="">Todas</MenuItem>
          {Object.entries(ACCIONES).map(([valor, a]) => <MenuItem key={valor} value={valor}>{a.texto}</MenuItem>)}
        </TextField>
        <BuscadorTabla placeholder="Comprobante, cliente, producto…" onBuscar={(t) => filtrar(() => setBusqueda(t))} />
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Fecha y hora</TableCell>
                <TableCell>Usuario</TableCell>
                <TableCell>Acción</TableCell>
                <TableCell>Registro</TableCell>
                <TableCell sx={{ minWidth: 200 }}>Qué cambió</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={6} /> : (
              <TableBody>
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay actividad con estos filtros.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {items.map((a) => {
                  const abierto = abierta === a.id
                  const conDetalle = a.cambios.length > 0
                  return (
                    <Fragment key={a.id}>
                      <TableRow
                        hover sx={{ cursor: conDetalle ? 'pointer' : 'default', '& > td': { borderBottom: abierto ? 0 : undefined } }}
                        onClick={() => { if (conDetalle) setAbierta(abierto ? null : a.id) }}
                      >
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatFechaHora(a.fecha)}</TableCell>
                        <TableCell>{a.usuario}</TableCell>
                        <TableCell><Chip size="small" variant="outlined" label={ACCIONES[a.accion].texto} color={ACCIONES[a.accion].color} /></TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>{a.registro}</Typography>
                          <Typography variant="caption" color="text.secondary">{nombreRegistro(a)}</Typography>
                        </TableCell>
                        <TableCell>{resumen(a)}</TableCell>
                        <TableCell align="right">
                          {conDetalle && (
                            <IconButton size="small" aria-label={abierto ? 'Ocultar detalle' : 'Ver detalle'} aria-expanded={abierto}>
                              {abierto ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
                            </IconButton>
                          )}
                        </TableCell>
                      </TableRow>
                      {conDetalle && (
                        <TableRow>
                          <TableCell colSpan={6} sx={{ py: 0, borderBottom: abierto ? undefined : 0 }}>
                            <Collapse in={abierto} unmountOnExit>
                              <Box py={2}>{a.cambios.map((c, i) => <Detalle key={i} cambio={c} />)}</Box>
                            </Collapse>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  )
                })}
              </TableBody>
            )}
          </Table>
        </TableContainer>
        {!!data?.total && (
          <PaginacionTabla
            total={data.total} pagina={pagina} tamanoPagina={TAMANO_PAGINA}
            totalPaginas={data.totalPaginas} onChange={setPagina}
          />
        )}
      </Paper>
    </Box>
  )
}
