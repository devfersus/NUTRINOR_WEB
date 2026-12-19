import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Tooltip, Typography, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, CircularProgress, MenuItem, Chip,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import EditIcon from '@mui/icons-material/Edit'
import ToggleOnIcon from '@mui/icons-material/ToggleOn'
import ToggleOffIcon from '@mui/icons-material/ToggleOff'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import { textoActivo } from '../../../shared/utils/excel'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'

import {
  getFormulas, getFormulaDetalle, crearFormula, actualizarFormula,
  activarFormula, desactivarFormula,
} from '../api/produccionApi'
import type { FormulaBalanceadoListadoDTO, RegistrarFormulaInsumoDTO } from '../api/produccionApi'
import { getProductosActivos, getAlmacenes, getUnidadesMedida } from '../../Inventario/api/inventarioApi'
import type { ProductoListadoDTO, AlmacenDTO, UnidadMedidaDTO } from '../../Inventario/interface/IInventario'
import { almacenHabitual } from '../../../shared/utils/almacenHabitual'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { parseFecha } from '../../../shared/utils/fechas'

interface InsumoLinea extends RegistrarFormulaInsumoDTO {
  _key: number
}

interface FormState {
  nombre: string
  descripcion: string
  idProducto: string
  insumos: InsumoLinea[]
}

const INICIAL: FormState = {
  nombre: '',
  descripcion: '',
  idProducto: '',
  insumos: [],
}

let _keyCounter = 1
function nuevaLinea(): InsumoLinea {
  return { _key: _keyCounter++, idProducto: 0, idAlmacen: 0, idUnidadMedida: 0, cantidad: 0, descripcion: '' }
}

export default function FormulaList() {
  const [data, setData] = useState<RespuestaPaginada<FormulaBalanceadoListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(INICIAL)
  const [guardando, setGuardando] = useState(false)
  const [errorForm, setErrorForm] = useState<string | null>(null)

  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])
  const [cargandoCatalogos, setCargandoCatalogos] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setData(await getFormulas({ pagina, tamanoPagina: 20, busqueda }))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las fórmulas.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function cargarCatalogos() {
    if (productos.length && almacenes.length && unidades.length) return
    setCargandoCatalogos(true)
    try {
      const [prods, alms, ums] = await Promise.all([
        getProductosActivos(), getAlmacenes(), getUnidadesMedida(),
      ])
      setProductos(prods)
      setAlmacenes(alms)
      setUnidades(ums)
    } catch {
      // No bloquear el modal si falla
    } finally {
      setCargandoCatalogos(false)
    }
  }

  async function abrirNuevo() {
    setEditId(null)
    setForm(INICIAL)
    setErrorForm(null)
    setFormOpen(true)
    await cargarCatalogos()
  }

  async function abrirEditar(id: number) {
    setEditId(id)
    setErrorForm(null)
    setFormOpen(true)
    await cargarCatalogos()
    try {
      const d = await getFormulaDetalle(id)
      setForm({
        nombre: d.nombre,
        descripcion: d.descripcion ?? '',
        idProducto: String(d.idProducto),
        insumos: d.insumos.map((ins) => ({
          _key: _keyCounter++,
          idProducto: ins.idProducto,
          idAlmacen: ins.idAlmacen,
          idUnidadMedida: ins.idUnidadMedida,
          cantidad: ins.cantidad,
          descripcion: ins.descripcion ?? '',
        })),
      })
    } catch (e) {
      setErrorForm(mensajeError(e, 'No se pudo cargar el detalle de la fórmula.'))
    }
  }

  function agregarInsumo() {
    setForm((p) => ({ ...p, insumos: [...p.insumos, nuevaLinea()] }))
  }

  function eliminarInsumo(key: number) {
    setForm((p) => ({ ...p, insumos: p.insumos.filter((l) => l._key !== key) }))
  }

  function setInsumo(key: number, campo: keyof RegistrarFormulaInsumoDTO, valor: unknown) {
    setForm((p) => ({
      ...p,
      insumos: p.insumos.map((l) => l._key === key ? { ...l, [campo]: valor } : l),
    }))
  }

  async function handleGuardar() {
    setErrorForm(null)
    if (!form.nombre.trim()) { setErrorForm('El nombre es obligatorio.'); return }
    if (!form.idProducto) { setErrorForm('El producto a producir es obligatorio.'); return }
    if (form.insumos.length === 0) { setErrorForm('La fórmula debe tener al menos un insumo.'); return }
    for (const ins of form.insumos) {
      if (!ins.idProducto) { setErrorForm('Todos los insumos deben tener un producto.'); return }
      if (!ins.idAlmacen) { setErrorForm('Todos los insumos deben tener un almacén.'); return }
      if (!ins.idUnidadMedida) { setErrorForm('Todos los insumos deben tener una unidad de medida.'); return }
      if (ins.cantidad <= 0) { setErrorForm('La cantidad de cada insumo debe ser mayor a 0.'); return }
    }

    setGuardando(true)
    try {
      const datos = {
        nombre: form.nombre,
        descripcion: form.descripcion || null,
        idProducto: Number(form.idProducto),
        insumos: form.insumos.map((ins) => ({
          idProducto: ins.idProducto,
          idAlmacen: ins.idAlmacen,
          idUnidadMedida: ins.idUnidadMedida,
          cantidad: ins.cantidad,
          descripcion: ins.descripcion || null,
        })),
      }
      if (editId) {
        await actualizarFormula(editId, datos)
      } else {
        await crearFormula(datos)
      }
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setErrorForm(mensajeError(e, 'No se pudo guardar la fórmula.'))
    } finally {
      setGuardando(false)
    }
  }

  async function handleToggle(item: FormulaBalanceadoListadoDTO) {
    try {
      if (item.activo) await desactivarFormula(item.id)
      else await activarFormula(item.id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cambiar el estado de la fórmula.'))
    }
  }

  const set = (campo: keyof Omit<FormState, 'insumos'>, valor: string) =>
    setForm((p) => ({ ...p, [campo]: valor }))

  return (
    <Box>
      <PageHeader
        titulo="Fórmulas de Alimento Balanceado"
        subtitulo="Recetas predefinidas para lotes de producción"
        accionExtra={(
          <BotonExcel
            nombre="Fórmulas"
            filas={(p) => getFormulas({ ...p, busqueda })}
            columnas={[
              { titulo: 'Nombre', valor: (x) => x.nombre },
              { titulo: 'Descripción', valor: (x) => x.descripcion },
              { titulo: 'Insumos', valor: (x) => x.totalInsumos },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
              { titulo: 'Fecha registro', valor: (x) => x.fechaRegistro, tipo: 'fecha' },
            ]}
          />
        )}
        labelBoton="Nueva fórmula"
        onAgregar={abrirNuevo}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por nombre de fórmula..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell align="right">Insumos</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Fecha registro</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={6} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay fórmulas registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((f) => (
                  <TableRow key={f.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{f.nombre}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {f.descripcion ?? '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Chip label={f.totalInsumos} size="small" color="info" variant="outlined" />
                    </TableCell>
                    <TableCell><EstadoChip activo={f.activo} /></TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {parseFecha(f.fechaRegistro).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Editar">
                          <IconButton size="small" onClick={() => abrirEditar(f.id)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={f.activo ? 'Desactivar' : 'Activar'}>
                          <IconButton
                            size="small"
                            color={f.activo ? 'error' : 'success'}
                            onClick={() => handleToggle(f)}
                          >
                            {f.activo
                              ? <ToggleOffIcon fontSize="small" />
                              : <ToggleOnIcon fontSize="small" />}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
          </Table>
        </TableContainer>

        {data && (
          <PaginacionTabla
            total={data.total}
            pagina={pagina}
            tamanoPagina={data.tamanoPagina}
            totalPaginas={data.totalPaginas}
            onChange={setPagina}
          />
        )}
      </Paper>

      {/* ─── FORMULARIO ─────────────────────────────────────────── */}
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editId ? 'Editar fórmula' : 'Nueva fórmula'}</DialogTitle>
        <DialogContent dividers>
          {errorForm && <Alert severity="error" sx={{ mb: 2 }}>{errorForm}</Alert>}
          <Grid container spacing={2}>
            <Grid item xs={12} sm={8}>
              <TextField
                label="Nombre *"
                fullWidth
                value={form.nombre}
                onChange={(e) => set('nombre', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                select
                label="Producto a producir *"
                fullWidth
                value={form.idProducto}
                onChange={(e) => set('idProducto', e.target.value)}
                disabled={cargandoCatalogos}
              >
                {productos.map((p) => (
                  <MenuItem key={p.id} value={p.id}>{p.descripcion}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Descripción"
                fullWidth
                multiline
                rows={2}
                value={form.descripcion}
                onChange={(e) => set('descripcion', e.target.value)}
              />
            </Grid>

            {/* Insumos */}
            <Grid item xs={12}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="subtitle2" fontWeight={600}>
                  Insumos ({form.insumos.length})
                </Typography>
                <Button
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={agregarInsumo}
                  variant="outlined"
                >
                  Agregar insumo
                </Button>
              </Box>

              {form.insumos.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                  No hay insumos. Haz clic en "Agregar insumo" para añadir materias primas.
                </Typography>
              )}

              {form.insumos.map((ins, idx) => (
                <Box
                  key={ins._key}
                  sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1.5, mb: 1 }}
                >
                  <Grid container spacing={1} alignItems="center">
                    <Grid item xs={12} sm={3}>
                      <TextField
                        select
                        label={`Insumo ${idx + 1} *`}
                        fullWidth
                        size="small"
                        value={ins.idProducto || ''}
                        onChange={(e) => {
                          const idProducto = Number(e.target.value)
                          setInsumo(ins._key, 'idProducto', idProducto)
                          const habitual = almacenHabitual(productos.find((p) => p.id === idProducto), almacenes)
                          if (habitual) setInsumo(ins._key, 'idAlmacen', habitual)
                        }}
                        disabled={cargandoCatalogos}
                      >
                        {productos.map((p) => (
                          <MenuItem key={p.id} value={p.id}>{p.descripcion}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={2}>
                      <TextField
                        select
                        label="Almacén *"
                        fullWidth
                        size="small"
                        value={ins.idAlmacen || ''}
                        onChange={(e) => setInsumo(ins._key, 'idAlmacen', Number(e.target.value))}
                        disabled={cargandoCatalogos}
                      >
                        {almacenes.map((a) => (
                          <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={6} sm={2}>
                      <TextField
                        label="Cantidad *"
                        type="number"
                        fullWidth
                        size="small"
                        value={ins.cantidad || ''}
                        onChange={(e) => setInsumo(ins._key, 'cantidad', Number(e.target.value))}
                        inputProps={{ min: 0.01, step: 0.01 }}
                      />
                    </Grid>
                    <Grid item xs={6} sm={2}>
                      <TextField
                        select
                        label="Unidad *"
                        fullWidth
                        size="small"
                        value={ins.idUnidadMedida || ''}
                        onChange={(e) => setInsumo(ins._key, 'idUnidadMedida', Number(e.target.value))}
                        disabled={cargandoCatalogos}
                      >
                        {unidades.map((u) => (
                          <MenuItem key={u.id} value={u.id}>{u.abreviatura}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={10} sm={2}>
                      <TextField
                        label="Descripción"
                        fullWidth
                        size="small"
                        value={ins.descripcion ?? ''}
                        onChange={(e) => setInsumo(ins._key, 'descripcion', e.target.value)}
                      />
                    </Grid>
                    <Grid item xs={2} sm={1}>
                      <Tooltip title="Eliminar insumo">
                        <IconButton size="small" color="error" onClick={() => eliminarInsumo(ins._key)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Grid>
                  </Grid>
                </Box>
              ))}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setFormOpen(false)} variant="outlined" disabled={guardando}>Cancelar</Button>
          <Button onClick={handleGuardar} variant="contained" disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : (editId ? 'Actualizar' : 'Guardar')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
