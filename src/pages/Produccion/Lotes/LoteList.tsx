import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, CircularProgress, MenuItem,
} from '@mui/material'
import PlayArrowOutlinedIcon from '@mui/icons-material/PlayArrowOutlined'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'

import {
  getLotes, crearLote, iniciarLote, completarLote, anularLote, getFormulasActivas,
} from '../api/produccionApi'
import type { LoteProduccionListadoDTO, FormulaBalanceadoListadoDTO } from '../api/produccionApi'
import { getProductosActivos, getAlmacenes } from '../../Inventario/api/inventarioApi'
import type { ProductoListadoDTO, AlmacenDTO } from '../../Inventario/interface/IInventario'
import { almacenHabitual } from '../../../shared/utils/almacenHabitual'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { hoyISO, parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'

const hoy = hoyISO()

interface LoteFormState {
  numeroLote: string
  idProducto: string
  idAlmacen: string
  cantidadPlanificada: string
  fechaInicio: string
  observacion: string
  idFormula: string
}

const FORM_INICIAL: LoteFormState = {
  numeroLote: '',
  idProducto: '',
  idAlmacen: '',
  cantidadPlanificada: '',
  fechaInicio: hoy,
  observacion: '',
  idFormula: '',
}

function formatFecha(f: string | null) {
  if (!f) return '—'
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

const estadoColor: Record<string, 'default' | 'info' | 'warning' | 'success' | 'error'> = {
  PLANIFICADO: 'info',
  EN_PROCESO: 'warning',
  COMPLETADO: 'success',
  ANULADO: 'error',
}

export default function LoteList() {
  const nombreProducto = useNombres('productos')
  const [data, setData] = useState<RespuestaPaginada<LoteProduccionListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<LoteFormState>(FORM_INICIAL)
  const [guardando, setGuardando] = useState(false)
  const [errorForm, setErrorForm] = useState<string | null>(null)

  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [formulas, setFormulas] = useState<FormulaBalanceadoListadoDTO[]>([])
  const [cargandoCatalogos, setCargandoCatalogos] = useState(false)

  const [completarOpen, setCompletarOpen] = useState(false)
  const [completarId, setCompletarId] = useState<number>(0)
  const [completarCantidad, setCompletarCantidad] = useState('')
  const [completarCosto, setCompletarCosto] = useState('')
  const [completarFecha, setCompletarFecha] = useState(hoy)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getLotes({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los lotes de producción.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function abrirNuevo() {
    setForm(FORM_INICIAL)
    setErrorForm(null)
    setFormOpen(true)
    if (!productos.length || !almacenes.length) {
      setCargandoCatalogos(true)
      try {
        const [prods, alms, fms] = await Promise.all([
          getProductosActivos(), getAlmacenes(), getFormulasActivas(),
        ])
        setProductos(prods)
        setAlmacenes(alms)
        setFormulas(fms)
      } catch {
        // No bloquear el modal si falla
      } finally {
        setCargandoCatalogos(false)
      }
    }
  }

  async function handleGuardar() {
    setErrorForm(null)
    if (!form.numeroLote.trim()) { setErrorForm('El número de lote es obligatorio.'); return }
    if (!form.idProducto) { setErrorForm('El producto es obligatorio.'); return }
    if (!form.idAlmacen) { setErrorForm('El almacén es obligatorio.'); return }
    if (!form.cantidadPlanificada || Number(form.cantidadPlanificada) <= 0) { setErrorForm('La cantidad planificada debe ser mayor a 0.'); return }
    if (!form.fechaInicio) { setErrorForm('La fecha de inicio es obligatoria.'); return }

    setGuardando(true)
    try {
      await crearLote({
        numeroLote: form.numeroLote,
        idProducto: Number(form.idProducto),
        idAlmacen: Number(form.idAlmacen),
        cantidadPlanificada: Number(form.cantidadPlanificada),
        fechaInicio: form.fechaInicio,
        observacion: form.observacion || null,
        idFormula: form.idFormula ? Number(form.idFormula) : null,
        pasos: [],
      })
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setErrorForm(mensajeError(e, 'No se pudo crear el lote.'))
    } finally {
      setGuardando(false)
    }
  }

  async function handleAccion(id: number, accion: 'iniciar' | 'anular') {
    try {
      if (accion === 'iniciar') await iniciarLote(id)
      else await anularLote(id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo realizar la acción.'))
    }
  }

  async function handleCompletar() {
    setGuardando(true)
    try {
      await completarLote(completarId, {
        cantidadProducida: Number(completarCantidad) || 0,
        costoTotal: Number(completarCosto) || 0,
        fechaFin: completarFecha,
      })
      setCompletarOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo completar el lote.'))
    } finally {
      setGuardando(false)
    }
  }

  const set = (campo: keyof LoteFormState, valor: string) =>
    setForm((p) => ({ ...p, [campo]: valor }))

  return (
    <Box>
      <PageHeader
        titulo="Lotes de Producción"
        subtitulo="Seguimiento y control de lotes de producción"
        accionExtra={(
          <BotonExcel
            nombre="Lotes de producción"
            filas={(p) => getLotes({ ...p, busqueda })}
            columnas={[
              { titulo: 'N° lote', valor: (x) => x.numeroLote },
              { titulo: 'Producto', valor: (x) => nombreProducto(x.idProducto) },
              { titulo: 'Fecha inicio', valor: (x) => x.fechaInicio, tipo: 'fecha' },
              { titulo: 'Fecha fin', valor: (x) => x.fechaFin, tipo: 'fecha' },
              { titulo: 'Cant. planificada', valor: (x) => x.cantidadPlanificada },
              { titulo: 'Cant. producida', valor: (x) => x.cantidadProducida },
              { titulo: 'Costo total', valor: (x) => x.costoTotal, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => x.estado },
            ]}
          />
        )}
        labelBoton="Nuevo lote"
        onAgregar={abrirNuevo}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por número de lote, producto..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>N° Lote</TableCell>
                <TableCell>Producto</TableCell>
                <TableCell>F. Inicio</TableCell>
                <TableCell>F. Fin</TableCell>
                <TableCell align="right">Cant. Planif.</TableCell>
                <TableCell align="right">Cant. Prod.</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={8} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay lotes de producción.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((lote) => (
                  <TableRow key={lote.idLoteProduccion} hover>
                    <TableCell><Typography variant="body2" fontFamily="monospace" fontWeight={500}>{lote.numeroLote}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{nombreProducto(lote.idProducto)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(lote.fechaInicio)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(lote.fechaFin)}</Typography></TableCell>
                    <TableCell align="right"><Typography variant="body2">{lote.cantidadPlanificada}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>{lote.cantidadProducida}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={lote.estado}
                        size="small"
                        color={estadoColor[lote.estado] ?? 'default'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        {lote.estado === 'PLANIFICADO' && (
                          <Tooltip title="Iniciar producción">
                            <IconButton size="small" color="info" onClick={() => handleAccion(lote.idLoteProduccion, 'iniciar')}>
                              <PlayArrowOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {lote.estado === 'EN_PROCESO' && (
                          <Tooltip title="Completar lote">
                            <IconButton size="small" color="success" onClick={() => { setCompletarId(lote.idLoteProduccion); setCompletarCantidad(''); setCompletarCosto(''); setCompletarFecha(hoy); setCompletarOpen(true) }}>
                              <CheckCircleOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {(lote.estado === 'PLANIFICADO' || lote.estado === 'EN_PROCESO') && (
                          <Tooltip title="Anular lote">
                            <IconButton size="small" color="error" onClick={() => handleAccion(lote.idLoteProduccion, 'anular')}>
                              <CancelOutlinedIcon fontSize="small" />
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

      {/* ─── FORMULARIO NUEVO LOTE ──────────────────────────────── */}
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nuevo lote de producción</DialogTitle>
        <DialogContent dividers>
          {errorForm && <Alert severity="error" sx={{ mb: 2 }}>{errorForm}</Alert>}
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="N° de lote *"
                fullWidth
                value={form.numeroLote}
                onChange={(e) => set('numeroLote', e.target.value)}
                placeholder="Ej: LOTE-2026-001"
                inputProps={{ maxLength: 20 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Fecha de inicio *"
                type="date"
                fullWidth
                value={form.fechaInicio}
                onChange={(e) => set('fechaInicio', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                label="Producto a producir *"
                fullWidth
                value={form.idProducto}
                onChange={(e) => {
                  set('idProducto', e.target.value)
                  const habitual = almacenHabitual(productos.find((p) => p.id === Number(e.target.value)), almacenes)
                  if (habitual) set('idAlmacen', String(habitual))
                }}
                disabled={cargandoCatalogos}
              >
                {productos.map((p) => (
                  <MenuItem key={p.id} value={p.id}>{p.descripcion}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                label="Almacén de destino *"
                fullWidth
                value={form.idAlmacen}
                onChange={(e) => set('idAlmacen', e.target.value)}
                disabled={cargandoCatalogos}
              >
                {almacenes.map((a) => (
                  <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Cantidad planificada *"
                type="number"
                fullWidth
                value={form.cantidadPlanificada}
                onChange={(e) => set('cantidadPlanificada', e.target.value)}
                inputProps={{ min: 0.01, step: 0.01 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                label="Fórmula (opcional)"
                fullWidth
                value={form.idFormula}
                onChange={(e) => set('idFormula', e.target.value)}
                disabled={cargandoCatalogos}
                helperText="Si se selecciona, se crearán los pasos de preparación automáticamente"
              >
                <MenuItem value="">Sin fórmula</MenuItem>
                {formulas.map((f) => (
                  <MenuItem key={f.id} value={f.id}>{f.nombre}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Observación"
                fullWidth
                multiline
                rows={2}
                value={form.observacion}
                onChange={(e) => set('observacion', e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setFormOpen(false)} variant="outlined" disabled={guardando}>Cancelar</Button>
          <Button onClick={handleGuardar} variant="contained" disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : 'Crear lote'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ─── DIALOG COMPLETAR LOTE ──────────────────────────────── */}
      <Dialog open={completarOpen} onClose={() => setCompletarOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Completar lote de producción</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                label="Cantidad producida *"
                type="number"
                fullWidth
                value={completarCantidad}
                onChange={(e) => setCompletarCantidad(e.target.value)}
                inputProps={{ min: 0.01, step: 0.01 }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Costo total"
                type="number"
                fullWidth
                value={completarCosto}
                onChange={(e) => setCompletarCosto(e.target.value)}
                inputProps={{ min: 0, step: 0.01 }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Fecha fin *"
                type="date"
                fullWidth
                value={completarFecha}
                onChange={(e) => setCompletarFecha(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setCompletarOpen(false)} variant="outlined" disabled={guardando}>Cancelar</Button>
          <Button onClick={handleCompletar} variant="contained" disabled={guardando || !completarCantidad}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : 'Completar lote'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
