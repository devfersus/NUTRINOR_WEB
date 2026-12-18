import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  Divider, Stack, TextField, MenuItem, Select, FormControl, InputLabel,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BotonImportarExcel from '../../../shared/components/BotonImportarExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'

import {
  getSolicitudesTraslado, getSolicitudTrasladoDetalle,
  aprobarSolicitud, rechazarSolicitud, registrarSolicitudTraslado, completarSolicitud,
} from '../api/almacenApi'
import type {
  SolicitudTrasladoListadoDTO, SolicitudTrasladoDetalleDTO,
  RegistrarDetalleSolicitudTrasladoDTO,
} from '../api/almacenApi'
import { getAlmacenes, getProductosActivos, getUnidadesMedida } from '../../Inventario/api/inventarioApi'
import type { AlmacenDTO, ProductoListadoDTO, UnidadMedidaDTO } from '../../Inventario/interface/IInventario'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { hoyISO, parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'
import { importarSolicitudesTraslado } from '../importaciones'

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  PENDIENTE: 'warning',
  APROBADA: 'success',
  RECHAZADA: 'error',
  COMPLETADA: 'info',
}

function formatFecha(f: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(f)) {
    const [y, m, d] = f.split('-')
    return `${d}/${m}/${y}`
  }
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

interface LineaForm {
  key: number
  idProducto: number | ''
  idUnidadMedida: number | ''
  cantidad: string
}

let lineaKey = 0

export default function SolicitudTrasladoList() {
  const nombreAlmacen = useNombres('almacenes')
  const nombreProducto = useNombres('productos')
  const [data, setData] = useState<RespuestaPaginada<SolicitudTrasladoListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [almacenMap, setAlmacenMap] = useState<Map<number, string>>(new Map())
  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])

  // Detalle
  const [detalleOpen, setDetalleOpen] = useState(false)
  const [detalle, setDetalle] = useState<SolicitudTrasladoDetalleDTO | null>(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)

  // Form nueva solicitud
  const [nuevaOpen, setNuevaOpen] = useState(false)
  const [formOrigen, setFormOrigen] = useState<number | ''>('')
  const [formDestino, setFormDestino] = useState<number | ''>('')
  const [formFecha, setFormFecha] = useState(hoyISO())
  const [formObservacion, setFormObservacion] = useState('')
  const [formLineas, setFormLineas] = useState<LineaForm[]>([{ key: ++lineaKey, idProducto: '', idUnidadMedida: '', cantidad: '' }])
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    void Promise.all([getAlmacenes(), getProductosActivos(), getUnidadesMedida()]).then(
      ([alms, prods, units]) => {
        setAlmacenes(alms as AlmacenDTO[])
        setAlmacenMap(new Map((alms as AlmacenDTO[]).map((a) => [a.id, a.nombre])))
        setProductos(prods as ProductoListadoDTO[])
        setUnidades(units as UnidadMedidaDTO[])
      }
    )
  }, [])

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getSolicitudesTraslado({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las solicitudes de traslado.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function handleCompletar(id: number) {
    if (!window.confirm('Se trasladará el stock de los productos de la solicitud entre los almacenes. ¿Continuar?')) return
    try {
      await completarSolicitud(id)
      void cargar()
      setDetalleOpen(false)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo completar el traslado.'))
    }
  }

  async function handleAprobar(id: number) {
    try {
      await aprobarSolicitud(id)
      void cargar()
      setDetalleOpen(false)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo aprobar la solicitud.'))
    }
  }

  async function handleRechazar(id: number) {
    try {
      await rechazarSolicitud(id)
      void cargar()
      setDetalleOpen(false)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo rechazar la solicitud.'))
    }
  }

  async function handleVerDetalle(id: number) {
    setDetalleOpen(true)
    setDetalle(null)
    setCargandoDetalle(true)
    try {
      const d = await getSolicitudTrasladoDetalle(id)
      setDetalle(d)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar el detalle.'))
      setDetalleOpen(false)
    } finally {
      setCargandoDetalle(false)
    }
  }

  function abrirNueva() {
    setFormOrigen('')
    setFormDestino('')
    setFormFecha(hoyISO())
    setFormObservacion('')
    setFormLineas([{ key: ++lineaKey, idProducto: '', idUnidadMedida: '', cantidad: '' }])
    setNuevaOpen(true)
  }

  function agregarLinea() {
    setFormLineas((prev) => [...prev, { key: ++lineaKey, idProducto: '', idUnidadMedida: '', cantidad: '' }])
  }

  function quitarLinea(key: number) {
    setFormLineas((prev) => prev.filter((l) => l.key !== key))
  }

  function updateLinea(key: number, campo: keyof Omit<LineaForm, 'key'>, valor: string | number) {
    setFormLineas((prev) => prev.map((l) => l.key === key ? { ...l, [campo]: valor } : l))
  }

  async function handleGuardar() {
    if (!formOrigen || !formDestino || formOrigen === formDestino) return
    const lineasValidas = formLineas.filter(
      (l) => l.idProducto !== '' && l.idUnidadMedida !== '' && Number(l.cantidad) > 0
    )
    if (lineasValidas.length === 0) return

    setGuardando(true)
    try {
      const detalles: RegistrarDetalleSolicitudTrasladoDTO[] = lineasValidas.map((l, i) => ({
        numeroItem: (i + 1) as unknown as number,
        idProducto: l.idProducto as number,
        idUnidadMedida: l.idUnidadMedida as number,
        cantidad: Number(l.cantidad),
      }))
      await registrarSolicitudTraslado({
        idAlmacenOrigen: formOrigen as number,
        idAlmacenDestino: formDestino as number,
        fechaSolicitud: formFecha,
        observacion: formObservacion || null,
        detalles,
      })
      setNuevaOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo registrar la solicitud.'))
    } finally {
      setGuardando(false)
    }
  }

  function getNombreAlmacen(id: number) {
    return almacenMap.get(id) ?? nombreAlmacen(id)
  }

  const lineasValidas = formLineas.filter(
    (l) => l.idProducto !== '' && l.idUnidadMedida !== '' && Number(l.cantidad) > 0
  ).length

  return (
    <Box>
      <PageHeader
        titulo="Solicitudes de Traslado"
        subtitulo="Transferencias de productos entre almacenes"
        accionExtra={(
          <BotonExcel
            nombre="Solicitudes de traslado"
            filas={(p) => getSolicitudesTraslado({ ...p, busqueda })}
            columnas={[
              { titulo: 'ID', valor: (x) => x.id },
              { titulo: 'Almacén origen', valor: (x) => getNombreAlmacen(x.idAlmacenOrigen) },
              { titulo: 'Almacén destino', valor: (x) => getNombreAlmacen(x.idAlmacenDestino) },
              { titulo: 'Fecha solicitud', valor: (x) => x.fechaSolicitud, tipo: 'fecha' },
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
              placeholder="Buscar solicitud..."
              onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
            />
          </Box>
          <BotonImportarExcel {...importarSolicitudesTraslado} onCargado={() => { void cargar() }} />
          <Button variant="contained" startIcon={<AddIcon />} onClick={abrirNueva}>
            Nueva solicitud
          </Button>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Almacén origen</TableCell>
                <TableCell>Almacén destino</TableCell>
                <TableCell>Fecha solicitud</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={6} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay solicitudes de traslado registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((sol) => (
                  <TableRow key={sol.id} hover>
                    <TableCell><Typography variant="body2" fontFamily="monospace">#{sol.id}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{getNombreAlmacen(sol.idAlmacenOrigen)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{getNombreAlmacen(sol.idAlmacenDestino)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(sol.fechaSolicitud)}</Typography></TableCell>
                    <TableCell>
                      <Chip label={sol.estado} size="small"
                        color={estadoColor[sol.estado] ?? 'default'} variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Ver detalle">
                          <IconButton size="small" onClick={() => handleVerDetalle(sol.id)}>
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {sol.estado === 'PENDIENTE' && (
                          <>
                            <Tooltip title="Aprobar">
                              <IconButton size="small" color="success" onClick={() => handleAprobar(sol.id)}>
                                <CheckCircleOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Rechazar">
                              <IconButton size="small" color="error" onClick={() => handleRechazar(sol.id)}>
                                <CancelOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        {sol.estado === 'APROBADO' && (
                          <Tooltip title="Completar traslado (mueve el stock)">
                            <IconButton size="small" color="primary" onClick={() => handleCompletar(sol.id)}>
                              <LocalShippingOutlinedIcon fontSize="small" />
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

      {/* ── Dialog nueva solicitud ── */}
      <Dialog open={nuevaOpen} onClose={() => setNuevaOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Nueva solicitud de traslado</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={1}>
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
              <FormControl fullWidth required>
                <InputLabel>Almacén origen</InputLabel>
                <Select label="Almacén origen" value={formOrigen}
                  onChange={(e) => setFormOrigen(e.target.value as number)}>
                  {almacenes.map((a) => (
                    <MenuItem key={a.id} value={a.id}
                      disabled={a.id === formDestino}>{a.nombre}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth required>
                <InputLabel>Almacén destino</InputLabel>
                <Select label="Almacén destino" value={formDestino}
                  onChange={(e) => setFormDestino(e.target.value as number)}>
                  {almacenes.map((a) => (
                    <MenuItem key={a.id} value={a.id}
                      disabled={a.id === formOrigen}>{a.nombre}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <TextField
              label="Fecha solicitud"
              type="date"
              value={formFecha}
              onChange={(e) => setFormFecha(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="Observación (opcional)"
              multiline rows={2}
              value={formObservacion}
              onChange={(e) => setFormObservacion(e.target.value)}
            />

            <Divider />
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Typography variant="subtitle2">Productos</Typography>
              <Button size="small" startIcon={<AddIcon />} onClick={agregarLinea}>
                Agregar producto
              </Button>
            </Box>

            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Producto</TableCell>
                  <TableCell>Unidad</TableCell>
                  <TableCell width={120}>Cantidad</TableCell>
                  <TableCell width={48} />
                </TableRow>
              </TableHead>
              <TableBody>
                {formLineas.map((linea) => (
                  <TableRow key={linea.key}>
                    <TableCell>
                      <Select size="small" fullWidth displayEmpty
                        value={linea.idProducto}
                        onChange={(e) => updateLinea(linea.key, 'idProducto', e.target.value as number)}>
                        <MenuItem value="" disabled>Seleccionar</MenuItem>
                        {productos.map((p) => (
                          <MenuItem key={p.id} value={p.id}>{p.descripcion}</MenuItem>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select size="small" fullWidth displayEmpty
                        value={linea.idUnidadMedida}
                        onChange={(e) => updateLinea(linea.key, 'idUnidadMedida', e.target.value as number)}>
                        <MenuItem value="" disabled>Seleccionar</MenuItem>
                        {unidades.map((u) => (
                          <MenuItem key={u.id} value={u.id}>{u.nombre}</MenuItem>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell>
                      <TextField size="small" type="number" inputProps={{ min: 0.01, step: 0.01 }}
                        value={linea.cantidad}
                        onChange={(e) => updateLinea(linea.key, 'cantidad', e.target.value)} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" color="error"
                        onClick={() => quitarLinea(linea.key)}
                        disabled={formLineas.length === 1}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNuevaOpen(false)}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={() => { void handleGuardar() }}
            disabled={!formOrigen || !formDestino || formOrigen === formDestino || lineasValidas === 0 || guardando}
          >
            {guardando ? 'Registrando...' : 'Registrar solicitud'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog detalle ── */}
      <Dialog open={detalleOpen} onClose={() => setDetalleOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Detalle — Solicitud de traslado</DialogTitle>
        <DialogContent dividers>
          {cargandoDetalle && <Typography>Cargando...</Typography>}
          {detalle && (
            <Stack spacing={2}>
              <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Almacén origen</Typography>
                  <Typography variant="body2">{getNombreAlmacen(detalle.idAlmacenOrigen)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Almacén destino</Typography>
                  <Typography variant="body2">{getNombreAlmacen(detalle.idAlmacenDestino)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Fecha solicitud</Typography>
                  <Typography variant="body2">{formatFecha(detalle.fechaSolicitud)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Estado</Typography>
                  <Box mt={0.5}>
                    <Chip label={detalle.estado} size="small"
                      color={estadoColor[detalle.estado] ?? 'default'} variant="outlined" />
                  </Box>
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
                    <TableCell>#</TableCell>
                    <TableCell>Producto ID</TableCell>
                    <TableCell>Unidad ID</TableCell>
                    <TableCell align="right">Cantidad</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.detalles.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{d.numeroItem}</TableCell>
                      <TableCell>{nombreProducto(d.idProducto)}</TableCell>
                      <TableCell>{d.idUnidadMedida}</TableCell>
                      <TableCell align="right">{d.cantidad}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          {detalle?.estado === 'APROBADO' && (
            <Button variant="contained" startIcon={<LocalShippingOutlinedIcon />}
              onClick={() => { void handleCompletar(detalle.id) }}>
              Completar traslado
            </Button>
          )}
          {detalle?.estado === 'PENDIENTE' && (
            <>
              <Button color="success" variant="contained" startIcon={<CheckCircleOutlineIcon />}
                onClick={() => { void handleAprobar(detalle.id) }}>
                Aprobar
              </Button>
              <Button color="error" variant="outlined" startIcon={<CancelOutlinedIcon />}
                onClick={() => { void handleRechazar(detalle.id) }}>
                Rechazar
              </Button>
            </>
          )}
          <Button onClick={() => setDetalleOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
