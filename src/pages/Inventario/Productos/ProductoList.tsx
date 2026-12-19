import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Tooltip, Typography, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, CircularProgress, MenuItem,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import RestoreIcon from '@mui/icons-material/RestoreFromTrash'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BotonImportarExcel from '../../../shared/components/BotonImportarExcel'
import { textoActivo } from '../../../shared/utils/excel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import ConfirmarEliminar from '../../../shared/components/ConfirmarEliminar'

import {
  getProductos, getProductoDetalle, registrarProducto, actualizarProducto,
  eliminarProducto, getCategorias, getUnidadesMedida, getAlmacenes, restaurarProducto,
} from '../api/inventarioApi'
import type { ProductoListadoDTO, RegistrarProductoDTO, CategoriaDTO, UnidadMedidaDTO, AlmacenDTO } from '../interface/IInventario'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { importarProductos } from '../importaciones'
import { mensajeError } from '../../../shared/api/errores'
import { invalidarNombres, useNombres } from '../../../shared/hooks/useNombres'

const INICIAL: RegistrarProductoDTO = {
  descripcion: '',
  idTipoProducto: 1,
  idUnidadMedida: 0,
  precioVenta: 0,
  precioCompra: 0,
  porcentajeGanancia: 0,
  stockMinimo: 0,
  idTipoImpuestoVenta: 1,
  afectoIcbper: false,
}

function formatMoney(v: number) {
  return `S/ ${v.toFixed(2)}`
}

export default function ProductoList() {
  const [data, setData] = useState<RespuestaPaginada<ProductoListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState<RegistrarProductoDTO>(INICIAL)
  const [categorias, setCategorias] = useState<CategoriaDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])
  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const nombreAlmacen = useNombres('almacenes')
  const [guardando, setGuardando] = useState(false)
  const [eliminarId, setEliminarId] = useState<number | null>(null)
  const [eliminando, setEliminando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getProductos({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los productos.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function abrirForm(id: number | null, rowData?: ProductoListadoDTO) {
    setEditId(id)
    setError(null)

    // Pre-cargar con datos del listado de inmediato (sin esperar al endpoint de detalle)
    if (id && rowData) {
      setForm({
        descripcion: rowData.descripcion,
        idTipoProducto: rowData.idTipoProducto,
        idCategoria: rowData.idCategoria ?? undefined,
        idUnidadMedida: rowData.idUnidadMedida,
        codigoBarra: rowData.codigoBarra ?? undefined,
        codigoInterno: rowData.codigoInterno ?? undefined,
        precioVenta: rowData.precioVenta,
        precioCompra: rowData.precioCompra,
        porcentajeGanancia: 0,
        stockMinimo: 0,
        idTipoImpuestoVenta: 1,
        afectoIcbper: false,
        idAlmacen: rowData.idAlmacen ?? undefined,
      })
    } else {
      setForm(INICIAL)
    }

    setFormOpen(true)

    const tareas: Promise<void>[] = []

    if (!categorias.length) {
      tareas.push(
        Promise.all([getCategorias(), getUnidadesMedida(), getAlmacenes(true)])
          .then(([cats, ums, alms]) => {
            setCategorias(cats)
            setUnidades(ums)
            setAlmacenes(alms)
          })
          .catch(() => {
            setError('No se pudieron cargar los catálogos.')
          }),
      )
    }

    if (id) {
      tareas.push(
        getProductoDetalle(id)
          .then((d) => {
            setForm({
              descripcion: d.descripcion,
              idTipoProducto: d.idTipoProducto,
              idCategoria: d.idCategoria ?? undefined,
              idUnidadMedida: d.idUnidadMedida,
              codigoBarra: d.codigoBarra ?? undefined,
              codigoInterno: d.codigoInterno ?? undefined,
              precioVenta: d.precioVenta,
              precioCompra: d.precioCompra,
              porcentajeGanancia: d.porcentajeGanancia,
              stockMinimo: d.stockMinimo,
              idTipoImpuestoVenta: d.idTipoImpuestoVenta,
              afectoIcbper: d.afectoIcbper,
              idAlmacen: d.idAlmacen ?? undefined,
            })
          })
          .catch(() => {
            // Si falla el detalle pero tenemos datos del listado, no bloqueamos
            if (!rowData) setError('No se pudo cargar el detalle del producto.')
          }),
      )
    }

    await Promise.all(tareas)
  }

  const set = (campo: keyof RegistrarProductoDTO, valor: unknown) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  async function handleGuardar() {
    if (!form.descripcion.trim()) {
      setError('La descripción es obligatoria.')
      return
    }
    if (!form.idUnidadMedida) {
      setError('Debe seleccionar una unidad de medida.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      if (editId) await actualizarProducto(editId, form)
      else await registrarProducto(form)
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el producto.'))
    } finally {
      setGuardando(false)
    }
  }

  async function handleRestaurar(id: number) {
    try {
      await restaurarProducto(id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo restaurar el producto.'))
    }
  }

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarProducto(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar el producto.'))
    } finally {
      setEliminando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Productos"
        subtitulo="Catálogo de productos e insumos"
        accionExtra={(<>
          <BotonImportarExcel {...importarProductos} onCargado={() => { invalidarNombres('productos'); void cargar() }} />
          <BotonExcel
            nombre="Productos"
            filas={(p) => getProductos({ ...p, busqueda })}
            columnas={[
              { titulo: 'Código interno', valor: (x) => x.codigoInterno },
              { titulo: 'Código de barras', valor: (x) => x.codigoBarra },
              { titulo: 'Descripción', valor: (x) => x.descripcion },
              { titulo: 'Almacén', valor: (x) => x.idAlmacen && nombreAlmacen(x.idAlmacen) },
              { titulo: 'Precio venta', valor: (x) => x.precioVenta, tipo: 'dinero' },
              { titulo: 'Precio compra', valor: (x) => x.precioCompra, tipo: 'dinero' },
              { titulo: 'Costo promedio', valor: (x) => x.costoPromedio, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        </>)}
        labelBoton="Nuevo producto"
        onAgregar={() => abrirForm(null)}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por código, descripción..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Código</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell>Almacén</TableCell>
                <TableCell align="right">Precio venta</TableCell>
                <TableCell align="right">Precio compra</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={7} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No se encontraron productos.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((prod) => (
                  <TableRow key={prod.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace">
                        {prod.codigoInterno ?? prod.codigoBarra ?? '—'}
                      </Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2" fontWeight={500}>{prod.descripcion}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{nombreAlmacen(prod.idAlmacen)}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={500}>{formatMoney(prod.precioVenta)}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">{formatMoney(prod.precioCompra)}</Typography>
                    </TableCell>
                    <TableCell><EstadoChip activo={prod.activo} /></TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Editar">
                          <IconButton size="small" onClick={() => abrirForm(prod.id, prod)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {prod.activo ? (
                          <Tooltip title="Eliminar">
                            <IconButton size="small" color="error" onClick={() => setEliminarId(prod.id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Restaurar">
                            <IconButton size="small" color="success" onClick={() => handleRestaurar(prod.id)}>
                              <RestoreIcon fontSize="small" />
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

      {/* Modal Form */}
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editId ? 'Editar producto' : 'Nuevo producto'}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField label="Descripción *" fullWidth value={form.descripcion}
                onChange={(e) => set('descripcion', e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Código interno" fullWidth value={form.codigoInterno ?? ''}
                onChange={(e) => set('codigoInterno', e.target.value || undefined)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Código de barra" fullWidth value={form.codigoBarra ?? ''}
                onChange={(e) => set('codigoBarra', e.target.value || undefined)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select label="Categoría" fullWidth value={form.idCategoria ?? ''}
                onChange={(e) => set('idCategoria', Number(e.target.value) || undefined)}>
                <MenuItem value="">Sin categoría</MenuItem>
                {categorias.map((c) => (
                  <MenuItem key={c.id} value={c.id}>{c.descripcion}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select label="Unidad de medida *" fullWidth value={form.idUnidadMedida || ''}
                onChange={(e) => set('idUnidadMedida', Number(e.target.value))}>
                {unidades.map((u) => (
                  <MenuItem key={u.id} value={u.id}>{u.nombre} ({u.abreviatura})</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField select label="Almacén" fullWidth value={almacenes.length ? form.idAlmacen ?? '' : ''}
                onChange={(e) => set('idAlmacen', Number(e.target.value) || undefined)}
                helperText="Sale ya elegido al vender, comprar o producir; se puede cambiar en cada operación.">
                <MenuItem value="">Sin almacén</MenuItem>
                {almacenes.filter((a) => a.activo || a.id === form.idAlmacen).map((a) => (
                  <MenuItem key={a.id} value={a.id}>{a.nombre}{a.activo ? '' : ' (inactivo)'}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField label="Precio de venta (S/)" type="number" fullWidth value={form.precioVenta}
                onChange={(e) => set('precioVenta', Number(e.target.value))}
                inputProps={{ min: 0, step: 0.01 }} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField label="Precio de compra (S/)" type="number" fullWidth value={form.precioCompra}
                onChange={(e) => set('precioCompra', Number(e.target.value))}
                inputProps={{ min: 0, step: 0.01 }} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField label="Stock mínimo" type="number" fullWidth value={form.stockMinimo}
                onChange={(e) => set('stockMinimo', Number(e.target.value))}
                inputProps={{ min: 0 }} />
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

      <ConfirmarEliminar open={!!eliminarId} onConfirmar={handleEliminar}
        onCancelar={() => setEliminarId(null)} cargando={eliminando} />
    </Box>
  )
}
