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

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BotonImportarExcel from '../../../shared/components/BotonImportarExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'

import {
  getMovimientos, getMovimientoDetalle, aplicarMovimiento, anularMovimiento,
  getTiposOperacion, getMotivos, registrarMovimiento,
} from '../api/almacenApi'
import type {
  MovimientoListadoDTO, MovimientoDetalleDTO,
  TipoOperacionDTO, MotivoMovimientoDTO,
  RegistrarDetalleMovimientoDTO,
} from '../api/almacenApi'
import { getAlmacenes, getProductosActivos, getUnidadesMedida } from '../../Inventario/api/inventarioApi'
import type { AlmacenDTO, ProductoListadoDTO, UnidadMedidaDTO } from '../../Inventario/interface/IInventario'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { fechaHoraLocalISO, hoyISO, parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'
import { importarMovimientos } from '../importaciones'

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
  PENDIENTE: 'warning',
  APLICADO: 'success',
  ANULADO: 'error',
}

const tipoMovLabel: Record<string, string> = {
  E: 'Entrada',
  S: 'Salida',
  T: 'Traslado',
}

function formatFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

interface LineaForm {
  key: number
  idProducto: number | ''
  idUnidadMedida: number | ''
  cantidad: string
  costoUnitario: string
}

let lineaKey = 0

export default function MovimientoList() {
  const nombreAlmacen = useNombres('almacenes')
  const nombreProducto = useNombres('productos')
  const [data, setData] = useState<RespuestaPaginada<MovimientoListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [almacenMap, setAlmacenMap] = useState<Map<number, string>>(new Map())
  const [tiposOp, setTiposOp] = useState<TipoOperacionDTO[]>([])
  const [tipoOpMap, setTipoOpMap] = useState<Map<number, TipoOperacionDTO>>(new Map())
  const [todosMotivos, setTodosMotivos] = useState<MotivoMovimientoDTO[]>([])
  const [motivoMap, setMotivoMap] = useState<Map<number, string>>(new Map())
  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])

  // Detalle
  const [detalleOpen, setDetalleOpen] = useState(false)
  const [detalle, setDetalle] = useState<MovimientoDetalleDTO | null>(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)

  // Form nuevo movimiento
  const [nuevoOpen, setNuevoOpen] = useState(false)
  const [formTipoOp, setFormTipoOp] = useState<number | ''>('')
  const [formMotivo, setFormMotivo] = useState<number | ''>('')
  const [formAlmacenOrigen, setFormAlmacenOrigen] = useState<number | ''>('')
  const [formAlmacenDestino, setFormAlmacenDestino] = useState<number | ''>('')
  const [formFecha, setFormFecha] = useState(hoyISO())
  const [formNumDoc, setFormNumDoc] = useState('')
  const [formObservacion, setFormObservacion] = useState('')
  const [formLineas, setFormLineas] = useState<LineaForm[]>([
    { key: ++lineaKey, idProducto: '', idUnidadMedida: '', cantidad: '', costoUnitario: '' },
  ])
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    void getAlmacenes()
      .then((alms) => {
        setAlmacenes(alms)
        setAlmacenMap(new Map(alms.map((a) => [a.id, a.nombre])))
      })
      .catch(() => {})

    void getTiposOperacion()
      .then((tipos) => {
        setTiposOp(tipos)
        setTipoOpMap(new Map(tipos.map((t) => [t.id, t])))
      })
      .catch(() => {})

    void getMotivos()
      .then((motivos) => {
        setTodosMotivos(motivos)
        setMotivoMap(new Map(motivos.map((m) => [m.id, m.nombre])))
      })
      .catch(() => {})

    void getProductosActivos()
      .then((prods) => setProductos(prods))
      .catch(() => {})

    void getUnidadesMedida()
      .then((units) => setUnidades(units))
      .catch(() => {})
  }, [])

  const motivosFiltrados = todosMotivos.filter(
    (m) => formTipoOp === '' || m.idTipoOperacion === formTipoOp
  )

  const tipoMovSeleccionado = formTipoOp !== '' ? tipoOpMap.get(formTipoOp as number)?.tipoMovimiento : undefined

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getMovimientos({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los movimientos.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function handleAplicar(id: number) {
    try { await aplicarMovimiento(id); void cargar() }
    catch (e) { setError(mensajeError(e, 'No se pudo aplicar el movimiento.')) }
  }

  async function handleAnular(id: number) {
    try { await anularMovimiento(id); void cargar() }
    catch (e) { setError(mensajeError(e, 'No se pudo anular el movimiento.')) }
  }

  async function handleVerDetalle(id: number) {
    setDetalleOpen(true)
    setDetalle(null)
    setCargandoDetalle(true)
    try {
      setDetalle(await getMovimientoDetalle(id))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar el detalle.'))
      setDetalleOpen(false)
    } finally {
      setCargandoDetalle(false)
    }
  }

  function abrirNuevo() {
    setFormTipoOp('')
    setFormMotivo('')
    setFormAlmacenOrigen('')
    setFormAlmacenDestino('')
    setFormFecha(hoyISO())
    setFormNumDoc('')
    setFormObservacion('')
    setFormLineas([{ key: ++lineaKey, idProducto: '', idUnidadMedida: '', cantidad: '', costoUnitario: '' }])
    setNuevoOpen(true)
  }

  function agregarLinea() {
    setFormLineas((p) => [...p, { key: ++lineaKey, idProducto: '', idUnidadMedida: '', cantidad: '', costoUnitario: '' }])
  }

  function quitarLinea(key: number) {
    setFormLineas((p) => p.filter((l) => l.key !== key))
  }

  function updateLinea(key: number, campo: keyof Omit<LineaForm, 'key'>, valor: string | number) {
    setFormLineas((p) => p.map((l) => l.key === key ? { ...l, [campo]: valor } : l))
  }

  async function handleGuardar() {
    if (!formTipoOp) return
    const lineasValidas = formLineas.filter(
      (l) => l.idProducto !== '' && l.idUnidadMedida !== '' && Number(l.cantidad) > 0
    )
    if (lineasValidas.length === 0) return

    setGuardando(true)
    try {
      const detalles: RegistrarDetalleMovimientoDTO[] = lineasValidas.map((l, i) => ({
        numeroItem: i + 1,
        idProducto: l.idProducto as number,
        idUnidadMedida: l.idUnidadMedida as number,
        cantidad: Number(l.cantidad),
        cantidadBase: Number(l.cantidad),
        costoUnitario: Number(l.costoUnitario) || 0,
      }))
      await registrarMovimiento({
        idTipoOperacion: formTipoOp as number,
        idMotivoMovimiento: formMotivo !== '' ? (formMotivo as number) : null,
        idAlmacenOrigen: formAlmacenOrigen !== '' ? (formAlmacenOrigen as number) : null,
        idAlmacenDestino: formAlmacenDestino !== '' ? (formAlmacenDestino as number) : null,
        fecha: fechaHoraLocalISO(formFecha),
        numeroDocumento: formNumDoc || null,
        observacion: formObservacion || null,
        detalles,
      })
      setNuevoOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo registrar el movimiento.'))
    } finally {
      setGuardando(false)
    }
  }

  function getNombreAlmacen(id: number | null) {
    if (!id) return '—'
    return almacenMap.get(id) ?? nombreAlmacen(id)
  }

  function getNombreTipoOp(id: number) {
    const t = tipoOpMap.get(id)
    if (!t) return `Tipo #${id}`
    return `${tipoMovLabel[t.tipoMovimiento] ?? t.tipoMovimiento} — ${t.nombre}`
  }

  function getNombreMotivo(id: number | null) {
    if (!id) return '—'
    return motivoMap.get(id) ?? `Motivo #${id}`
  }

  const lineasValidas = formLineas.filter(
    (l) => l.idProducto !== '' && l.idUnidadMedida !== '' && Number(l.cantidad) > 0
  ).length

  return (
    <Box>
      <PageHeader
        titulo="Movimientos de Almacén"
        subtitulo="Entradas, salidas y traslados de inventario"
        accionExtra={(
          <BotonExcel
            nombre="Movimientos de almacén"
            filas={(p) => getMovimientos({ ...p, busqueda })}
            columnas={[
              { titulo: 'N° documento', valor: (x) => x.numeroDocumento ?? `#${x.id}` },
              { titulo: 'Fecha', valor: (x) => x.fecha, tipo: 'fecha' },
              { titulo: 'Tipo operación', valor: (x) => getNombreTipoOp(x.idTipoOperacion) },
              { titulo: 'Motivo', valor: (x) => x.idMotivoMovimiento && getNombreMotivo(x.idMotivoMovimiento) },
              { titulo: 'Almacén origen', valor: (x) => x.idAlmacenOrigen && getNombreAlmacen(x.idAlmacenOrigen) },
              { titulo: 'Almacén destino', valor: (x) => x.idAlmacenDestino && getNombreAlmacen(x.idAlmacenDestino) },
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
              placeholder="Buscar por número de documento..."
              onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
            />
          </Box>
          <BotonImportarExcel {...importarMovimientos} onCargado={() => { void cargar() }} />
          <Button variant="contained" startIcon={<AddIcon />} onClick={abrirNuevo}>
            Nuevo movimiento
          </Button>
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nº Doc.</TableCell>
                <TableCell>Fecha</TableCell>
                <TableCell>Tipo operación</TableCell>
                <TableCell>Motivo</TableCell>
                <TableCell>Almacén origen</TableCell>
                <TableCell>Almacén destino</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={8} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay movimientos registrados.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((mov) => (
                  <TableRow key={mov.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace">
                        {mov.numeroDocumento ?? `#${mov.id}`}
                      </Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(mov.fecha)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{getNombreTipoOp(mov.idTipoOperacion)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{getNombreMotivo(mov.idMotivoMovimiento)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{getNombreAlmacen(mov.idAlmacenOrigen)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{getNombreAlmacen(mov.idAlmacenDestino)}</Typography></TableCell>
                    <TableCell>
                      <Chip label={mov.estado} size="small"
                        color={estadoColor[mov.estado] ?? 'default'} variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Ver detalle">
                          <IconButton size="small" onClick={() => handleVerDetalle(mov.id)}>
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {mov.estado === 'BORRADOR' && (
                          <>
                            <Tooltip title="Aplicar movimiento">
                              <IconButton size="small" color="success" onClick={() => handleAplicar(mov.id)}>
                                <CheckCircleOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Anular">
                              <IconButton size="small" color="error" onClick={() => handleAnular(mov.id)}>
                                <CancelOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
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

      {/* ── Dialog nuevo movimiento ── */}
      <Dialog open={nuevoOpen} onClose={() => setNuevoOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Nuevo movimiento de almacén</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={1}>
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
              <FormControl fullWidth required>
                <InputLabel>Tipo de operación</InputLabel>
                <Select label="Tipo de operación" value={formTipoOp}
                  onChange={(e) => { setFormTipoOp(e.target.value as number); setFormMotivo('') }}>
                  {tiposOp.map((t) => (
                    <MenuItem key={t.id} value={t.id}>
                      {tipoMovLabel[t.tipoMovimiento] ?? t.tipoMovimiento} — {t.nombre}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth>
                <InputLabel>Motivo (opcional)</InputLabel>
                <Select label="Motivo (opcional)" value={formMotivo}
                  onChange={(e) => setFormMotivo(e.target.value as number)}
                  disabled={!formTipoOp}>
                  <MenuItem value=""><em>Sin motivo</em></MenuItem>
                  {motivosFiltrados.map((m) => (
                    <MenuItem key={m.id} value={m.id}>{m.nombre}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Almacén origen: Salida y Traslado */}
              {(tipoMovSeleccionado === 'S' || tipoMovSeleccionado === 'T') && (
                <FormControl fullWidth>
                  <InputLabel>Almacén origen</InputLabel>
                  <Select label="Almacén origen" value={formAlmacenOrigen}
                    onChange={(e) => setFormAlmacenOrigen(e.target.value as number)}>
                    <MenuItem value=""><em>Sin almacén</em></MenuItem>
                    {almacenes.map((a) => (
                      <MenuItem key={a.id} value={a.id}
                        disabled={a.id === formAlmacenDestino}>{a.nombre}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}

              {/* Almacén destino: Entrada y Traslado */}
              {(tipoMovSeleccionado === 'E' || tipoMovSeleccionado === 'T') && (
                <FormControl fullWidth>
                  <InputLabel>Almacén destino</InputLabel>
                  <Select label="Almacén destino" value={formAlmacenDestino}
                    onChange={(e) => setFormAlmacenDestino(e.target.value as number)}>
                    <MenuItem value=""><em>Sin almacén</em></MenuItem>
                    {almacenes.map((a) => (
                      <MenuItem key={a.id} value={a.id}
                        disabled={a.id === formAlmacenOrigen}>{a.nombre}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}

              <TextField label="Fecha" type="date" value={formFecha}
                onChange={(e) => setFormFecha(e.target.value)}
                InputLabelProps={{ shrink: true }} />
              <TextField label="Nº Documento (opcional)" value={formNumDoc}
                onChange={(e) => setFormNumDoc(e.target.value)} inputProps={{ maxLength: 30 }} />
            </Box>
            <TextField label="Observación (opcional)" multiline rows={2}
              value={formObservacion} onChange={(e) => setFormObservacion(e.target.value)} />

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
                  <TableCell width={110}>Cantidad</TableCell>
                  <TableCell width={130}>Costo unit.</TableCell>
                  <TableCell width={48} />
                </TableRow>
              </TableHead>
              <TableBody>
                {formLineas.map((linea) => (
                  <TableRow key={linea.key}>
                    <TableCell>
                      <Select size="small" fullWidth displayEmpty value={linea.idProducto}
                        onChange={(e) => updateLinea(linea.key, 'idProducto', e.target.value as number)}>
                        <MenuItem value="" disabled>Seleccionar</MenuItem>
                        {productos.map((p) => (
                          <MenuItem key={p.id} value={p.id}>{p.descripcion}</MenuItem>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select size="small" fullWidth displayEmpty value={linea.idUnidadMedida}
                        onChange={(e) => updateLinea(linea.key, 'idUnidadMedida', e.target.value as number)}>
                        <MenuItem value="" disabled>Seleccionar</MenuItem>
                        {unidades.map((u) => (
                          <MenuItem key={u.id} value={u.id}>{u.nombre}</MenuItem>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell>
                      <TextField size="small" type="number" inputProps={{ min: 0.0001, step: 0.01 }}
                        value={linea.cantidad}
                        onChange={(e) => updateLinea(linea.key, 'cantidad', e.target.value)} />
                    </TableCell>
                    <TableCell>
                      <TextField size="small" type="number" inputProps={{ min: 0, step: 0.01 }}
                        value={linea.costoUnitario}
                        onChange={(e) => updateLinea(linea.key, 'costoUnitario', e.target.value)} />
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
          <Button onClick={() => setNuevoOpen(false)}>Cancelar</Button>
          <Button variant="contained"
            onClick={() => { void handleGuardar() }}
            disabled={!formTipoOp || lineasValidas === 0 || guardando}>
            {guardando ? 'Registrando...' : 'Registrar movimiento'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog detalle ── */}
      <Dialog open={detalleOpen} onClose={() => setDetalleOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Detalle del movimiento</DialogTitle>
        <DialogContent dividers>
          {cargandoDetalle && <Typography>Cargando...</Typography>}
          {detalle && (
            <Stack spacing={2}>
              <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Tipo operación</Typography>
                  <Typography variant="body2">{getNombreTipoOp(detalle.idTipoOperacion)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Motivo</Typography>
                  <Typography variant="body2">{getNombreMotivo(detalle.idMotivoMovimiento)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Nº Documento</Typography>
                  <Typography variant="body2" fontFamily="monospace">{detalle.numeroDocumento ?? '—'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Fecha</Typography>
                  <Typography variant="body2">{formatFecha(detalle.fecha)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Almacén origen</Typography>
                  <Typography variant="body2">{getNombreAlmacen(detalle.idAlmacenOrigen)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Almacén destino</Typography>
                  <Typography variant="body2">{getNombreAlmacen(detalle.idAlmacenDestino)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Estado</Typography>
                  <Chip label={detalle.estado} size="small"
                    color={estadoColor[detalle.estado] ?? 'default'} variant="outlined" />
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
                    <TableCell align="right">Cantidad</TableCell>
                    <TableCell align="right">Costo unitario</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.detalles.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{d.numeroItem}</TableCell>
                      <TableCell>{nombreProducto(d.idProducto)}</TableCell>
                      <TableCell align="right">{d.cantidad}</TableCell>
                      <TableCell align="right">S/ {d.costoUnitario.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetalleOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
