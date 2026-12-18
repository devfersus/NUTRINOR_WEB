import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  Divider, Stack, TextField, MenuItem, Select, FormControl, InputLabel,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BotonImportarExcel from '../../../shared/components/BotonImportarExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'

import {
  getTomasInventario, getTomaInventarioDetalle,
  cerrarTomaInventario, abrirTomaInventario,
  registrarConteoToma, ajustarDetalleToma,
} from '../api/almacenApi'
import type { TomaInventarioListadoDTO, TomaInventarioDetalleDTO } from '../api/almacenApi'
import { getAlmacenes } from '../../Inventario/api/inventarioApi'
import type { AlmacenDTO } from '../../Inventario/interface/IInventario'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'
import { importarConteos } from '../importaciones'

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'info'> = {
  ABIERTA: 'warning',
  CERRADA: 'success',
  AJUSTADA: 'info',
}

function formatFechaHora(f: string) {
  return parseFecha(f).toLocaleString('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function TomaInventarioList() {
  const nombreAlmacen = useNombres('almacenes')
  const nombreProducto = useNombres('productos')
  const [data, setData] = useState<RespuestaPaginada<TomaInventarioListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [almacenMap, setAlmacenMap] = useState<Map<number, string>>(new Map())

  // Detalle
  const [detalleOpen, setDetalleOpen] = useState(false)
  const [detalle, setDetalle] = useState<TomaInventarioDetalleDTO | null>(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)

  // Form abrir toma
  const [abrirOpen, setAbrirOpen] = useState(false)
  const [formIdAlmacen, setFormIdAlmacen] = useState<number | ''>('')
  const [formObservacion, setFormObservacion] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    void getAlmacenes().then((alms: AlmacenDTO[]) => {
      setAlmacenes(alms)
      setAlmacenMap(new Map(alms.map((a) => [a.id, a.nombre])))
    })
  }, [])

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getTomasInventario({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las tomas de inventario.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function handleCerrar(id: number) {
    if (!window.confirm('Al cerrar la toma se ajustará el stock de todos los productos con diferencia. ¿Continuar?')) return
    try {
      await cerrarTomaInventario(id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cerrar la toma de inventario.'))
    }
  }

  async function guardarConteo(idToma: number, idDetalle: number, cantidad: number) {
    try {
      await registrarConteoToma(idToma, idDetalle, cantidad)
      setDetalle(await getTomaInventarioDetalle(idToma))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el conteo.'))
    }
  }

  async function ajustar(idToma: number, idDetalle: number) {
    try {
      await ajustarDetalleToma(idToma, idDetalle)
      setDetalle(await getTomaInventarioDetalle(idToma))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo ajustar el stock.'))
    }
  }

  async function handleVerDetalle(id: number) {
    setDetalleOpen(true)
    setDetalle(null)
    setCargandoDetalle(true)
    try {
      const d = await getTomaInventarioDetalle(id)
      setDetalle(d)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar el detalle.'))
      setDetalleOpen(false)
    } finally {
      setCargandoDetalle(false)
    }
  }

  async function handleAbrir() {
    if (!formIdAlmacen) return
    setGuardando(true)
    try {
      await abrirTomaInventario({
        idAlmacen: formIdAlmacen,
        observacion: formObservacion || null,
      })
      setAbrirOpen(false)
      setFormIdAlmacen('')
      setFormObservacion('')
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo abrir la toma de inventario.'))
    } finally {
      setGuardando(false)
    }
  }

  function getNombreAlmacen(id: number) {
    return almacenMap.get(id) ?? nombreAlmacen(id)
  }

  return (
    <Box>
      <PageHeader
        titulo="Toma de Inventario"
        subtitulo="Control y ajuste de stock físico por almacén"
        accionExtra={(
          <BotonExcel
            nombre="Tomas de inventario"
            filas={(p) => getTomasInventario({ ...p, busqueda })}
            columnas={[
              { titulo: 'ID', valor: (x) => x.id },
              { titulo: 'Almacén', valor: (x) => getNombreAlmacen(x.idAlmacen) },
              { titulo: 'Fecha inicio', valor: (x) => x.fechaInicio, tipo: 'fechaHora' },
              { titulo: 'Fecha cierre', valor: (x) => x.fechaFin, tipo: 'fechaHora' },
              { titulo: 'Estado', valor: (x) => x.estado },
            ]}
          />
        )}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider"
          display="flex" alignItems="center" gap={2}>
          <Box flex={1}>
            <BuscadorTabla
              placeholder="Buscar toma de inventario..."
              onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
            />
          </Box>
          <BotonImportarExcel {...importarConteos} onCargado={() => { void cargar() }} />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setAbrirOpen(true)}
          >
            Abrir toma
          </Button>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Almacén</TableCell>
                <TableCell>Fecha inicio</TableCell>
                <TableCell>Fecha cierre</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={6} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay tomas de inventario registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((toma) => (
                  <TableRow key={toma.id} hover>
                    <TableCell><Typography variant="body2" fontFamily="monospace">#{toma.id}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{getNombreAlmacen(toma.idAlmacen)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{formatFechaHora(toma.fechaInicio)}</Typography></TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {toma.fechaFin ? formatFechaHora(toma.fechaFin) : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={toma.estado} size="small"
                        color={estadoColor[toma.estado] ?? 'default'} variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Ver detalle">
                          <IconButton size="small" onClick={() => handleVerDetalle(toma.id)}>
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {toma.estado === 'ABIERTA' && (
                          <Tooltip title="Cerrar toma">
                            <IconButton size="small" color="warning" onClick={() => handleCerrar(toma.id)}>
                              <LockOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
          </Table>
        </TableContainer>
        {data && (
          <PaginacionTabla total={data.total} pagina={pagina} tamanoPagina={data.tamanoPagina}
            totalPaginas={data.totalPaginas} onChange={setPagina} />
        )}
      </Paper>

      {/* ── Dialog abrir toma ── */}
      <Dialog open={abrirOpen} onClose={() => setAbrirOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Abrir toma de inventario</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={1}>
            <FormControl fullWidth required>
              <InputLabel>Almacén</InputLabel>
              <Select
                label="Almacén"
                value={formIdAlmacen}
                onChange={(e) => setFormIdAlmacen(e.target.value as number)}
              >
                {almacenes.map((a) => (
                  <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Observación (opcional)"
              multiline
              rows={3}
              value={formObservacion}
              onChange={(e) => setFormObservacion(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAbrirOpen(false)}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={() => { void handleAbrir() }}
            disabled={!formIdAlmacen || guardando}
          >
            {guardando ? 'Abriendo...' : 'Abrir toma'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog detalle ── */}
      <Dialog open={detalleOpen} onClose={() => setDetalleOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Detalle — Toma de inventario</DialogTitle>
        <DialogContent dividers>
          {cargandoDetalle && <Typography>Cargando...</Typography>}
          {detalle && (
            <Stack spacing={2}>
              <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Almacén</Typography>
                  <Typography variant="body2">{getNombreAlmacen(detalle.idAlmacen)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Estado</Typography>
                  <Box mt={0.5}>
                    <Chip label={detalle.estado} size="small"
                      color={estadoColor[detalle.estado] ?? 'default'} variant="outlined" />
                  </Box>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Fecha inicio</Typography>
                  <Typography variant="body2">{formatFechaHora(detalle.fechaInicio)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Fecha cierre</Typography>
                  <Typography variant="body2">{detalle.fechaFin ? formatFechaHora(detalle.fechaFin) : '—'}</Typography>
                </Box>
                {detalle.observacion && (
                  <Box gridColumn="1 / -1">
                    <Typography variant="caption" color="text.secondary">Observación</Typography>
                    <Typography variant="body2">{detalle.observacion}</Typography>
                  </Box>
                )}
              </Box>
              <Divider />
              <Typography variant="subtitle2">Productos ({detalle.detalles.length})</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Producto</TableCell>
                    <TableCell align="right">Stock sistema</TableCell>
                    <TableCell align="right">Stock contado</TableCell>
                    <TableCell align="right">Diferencia</TableCell>
                    <TableCell>Ajustado</TableCell>
                    {detalle.estado === 'ABIERTA' && <TableCell />}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.detalles.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{nombreProducto(d.idProducto)}</TableCell>
                      <TableCell align="right">{d.stockSistema}</TableCell>
                      <TableCell align="right">
                        {detalle.estado === 'ABIERTA' && !d.ajustado ? (
                          <TextField size="small" type="number" sx={{ width: 110 }}
                            defaultValue={d.stockContado ?? ''}
                            inputProps={{ min: 0, step: '0.01', style: { textAlign: 'right' } }}
                            onBlur={(e) => {
                              const v = e.target.value
                              if (v === '' || Number(v) === d.stockContado) return
                              void guardarConteo(detalle.id, d.id, Number(v))
                            }} />
                        ) : (d.stockContado ?? '—')}
                      </TableCell>
                      <TableCell align="right">
                        {d.diferencia != null ? (
                          <Typography variant="body2"
                            color={d.diferencia < 0 ? 'error' : d.diferencia > 0 ? 'success.main' : 'text.secondary'}>
                            {d.diferencia > 0 ? `+${d.diferencia}` : d.diferencia}
                          </Typography>
                        ) : '—'}
                      </TableCell>
                      <TableCell>
                        <Chip label={d.ajustado ? 'Sí' : 'No'} size="small"
                          color={d.ajustado ? 'success' : 'default'} variant="outlined" />
                      </TableCell>
                      {detalle.estado === 'ABIERTA' && (
                        <TableCell>
                          {!d.ajustado && d.stockContado != null && (
                            <Button size="small" variant="outlined" onClick={() => void ajustar(detalle.id, d.id)}>
                              Ajustar
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          {detalle?.estado === 'ABIERTA' && (
            <Button color="warning" variant="contained" startIcon={<LockOutlinedIcon />}
              onClick={() => { void handleCerrar(detalle.id); setDetalleOpen(false) }}>
              Cerrar toma
            </Button>
          )}
          <Button onClick={() => setDetalleOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
