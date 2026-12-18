import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Tooltip, Typography, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, CircularProgress, MenuItem, Chip, Autocomplete,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import ToggleOnIcon from '@mui/icons-material/ToggleOn'
import ToggleOffIcon from '@mui/icons-material/ToggleOff'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BotonImportarExcel from '../../../shared/components/BotonImportarExcel'
import { textoActivo } from '../../../shared/utils/excel'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'

import {
  getBonificaciones, getBonificacionDetalle, crearBonificacion, actualizarBonificacion,
  activarBonificacion, desactivarBonificacion,
  getProductosActivos, getCategorias, getUnidadesMedida,
} from '../api/inventarioApi'
import type {
  BonificacionListadoDTO, ProductoListadoDTO, CategoriaDTO, UnidadMedidaDTO,
} from '../interface/IInventario'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { importarBonificaciones } from '../importaciones'
import { fechaISO, hoyISO } from '../../../shared/utils/fechas'

const hoy = hoyISO()
const enUnMes = fechaISO(new Date(Date.now() + 30 * 86400000))

interface FormState {
  nombre: string
  tipoBonificacion: string
  idProductoBonificacion: string
  cantidadBonificacion: string
  valorBonificacion: string
  esPorcentaje: boolean
  cantidadMinima: string
  idUnidadMedida: string
  fechaDesde: string
  fechaHasta: string
  limiteUso: string
  aplicarA: string
  idProductos: number[]
  idCategorias: number[]
}

const INICIAL: FormState = {
  nombre: '',
  tipoBonificacion: 'P',
  idProductoBonificacion: '',
  cantidadBonificacion: '',
  valorBonificacion: '',
  esPorcentaje: false,
  cantidadMinima: '',
  idUnidadMedida: '',
  fechaDesde: hoy,
  fechaHasta: enUnMes,
  limiteUso: '',
  aplicarA: 'P',
  idProductos: [],
  idCategorias: [],
}

function labelTipoBon(t: string) {
  return t === 'P' ? 'Producto gratis' : 'Rebate monetario'
}
function labelAplica(a: string) {
  return a === 'P' ? 'Productos' : 'Categorías'
}

export default function BonificacionList() {
  const [data, setData] = useState<RespuestaPaginada<BonificacionListadoDTO> | null>(null)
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
  const [categorias, setCategorias] = useState<CategoriaDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])
  const [cargandoCatalogos, setCargandoCatalogos] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setData(await getBonificaciones({ pagina, tamanoPagina: 20, busqueda }))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las bonificaciones.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function cargarCatalogos() {
    if (productos.length && categorias.length && unidades.length) return
    setCargandoCatalogos(true)
    try {
      const [prods, cats, ums] = await Promise.all([
        getProductosActivos(), getCategorias(), getUnidadesMedida(),
      ])
      setProductos(prods)
      setCategorias(cats)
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
      const d = await getBonificacionDetalle(id)
      setForm({
        nombre: d.nombre,
        tipoBonificacion: d.tipoBonificacion,
        idProductoBonificacion: d.idProductoBonificacion != null ? String(d.idProductoBonificacion) : '',
        cantidadBonificacion: d.cantidadBonificacion != null ? String(d.cantidadBonificacion) : '',
        valorBonificacion: d.valorBonificacion != null ? String(d.valorBonificacion) : '',
        esPorcentaje: d.esPorcentaje,
        cantidadMinima: String(d.cantidadMinima),
        idUnidadMedida: String(d.idUnidadMedida),
        fechaDesde: d.fechaDesde,
        fechaHasta: d.fechaHasta,
        limiteUso: d.limiteUso != null ? String(d.limiteUso) : '',
        aplicarA: d.aplicarA,
        idProductos: d.idProductos,
        idCategorias: d.idCategorias,
      })
    } catch (e) {
      setErrorForm(mensajeError(e, 'No se pudo cargar el detalle de la bonificación.'))
    }
  }

  async function handleGuardar() {
    setErrorForm(null)
    if (!form.nombre.trim()) { setErrorForm('El nombre es obligatorio.'); return }
    if (!form.cantidadMinima || Number(form.cantidadMinima) <= 0) { setErrorForm('La cantidad mínima debe ser mayor a 0.'); return }
    if (!form.idUnidadMedida) { setErrorForm('La unidad de medida es obligatoria.'); return }
    if (!form.fechaDesde || !form.fechaHasta) { setErrorForm('Las fechas son obligatorias.'); return }
    if (form.fechaHasta < form.fechaDesde) { setErrorForm('La fecha fin no puede ser anterior a la fecha inicio.'); return }

    if (!editId) {
      if (form.tipoBonificacion === 'P') {
        if (!form.idProductoBonificacion) { setErrorForm('El producto a bonificar es obligatorio.'); return }
        if (!form.cantidadBonificacion || Number(form.cantidadBonificacion) <= 0) { setErrorForm('La cantidad de bonificación debe ser mayor a 0.'); return }
      } else {
        if (!form.valorBonificacion || Number(form.valorBonificacion) <= 0) { setErrorForm('El valor de bonificación debe ser mayor a 0.'); return }
        if (form.esPorcentaje && Number(form.valorBonificacion) > 100) { setErrorForm('El porcentaje no puede superar 100.'); return }
      }
    }

    setGuardando(true)
    try {
      if (editId) {
        await actualizarBonificacion(editId, {
          nombre: form.nombre,
          cantidadBonificacion: form.cantidadBonificacion ? Number(form.cantidadBonificacion) : null,
          valorBonificacion: form.valorBonificacion ? Number(form.valorBonificacion) : null,
          cantidadMinima: Number(form.cantidadMinima),
          fechaDesde: form.fechaDesde,
          fechaHasta: form.fechaHasta,
          limiteUso: form.limiteUso ? Number(form.limiteUso) : null,
          idProductos: form.aplicarA === 'P' ? form.idProductos : [],
          idCategorias: form.aplicarA === 'C' ? form.idCategorias : [],
        })
      } else {
        await crearBonificacion({
          nombre: form.nombre,
          tipoBonificacion: form.tipoBonificacion,
          idProductoBonificacion: form.tipoBonificacion === 'P' ? Number(form.idProductoBonificacion) : null,
          cantidadBonificacion: form.tipoBonificacion === 'P' ? Number(form.cantidadBonificacion) : null,
          valorBonificacion: form.tipoBonificacion === 'M' ? Number(form.valorBonificacion) : null,
          esPorcentaje: form.tipoBonificacion === 'M' ? form.esPorcentaje : false,
          cantidadMinima: Number(form.cantidadMinima),
          idUnidadMedida: Number(form.idUnidadMedida),
          fechaDesde: form.fechaDesde,
          fechaHasta: form.fechaHasta,
          limiteUso: form.limiteUso ? Number(form.limiteUso) : null,
          aplicarA: form.aplicarA,
          idProductos: form.aplicarA === 'P' ? form.idProductos : [],
          idCategorias: form.aplicarA === 'C' ? form.idCategorias : [],
        })
      }
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setErrorForm(mensajeError(e, 'No se pudo guardar la bonificación.'))
    } finally {
      setGuardando(false)
    }
  }

  async function handleToggle(item: BonificacionListadoDTO) {
    try {
      if (item.activo) await desactivarBonificacion(item.id)
      else await activarBonificacion(item.id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cambiar el estado de la bonificación.'))
    }
  }

  const set = (campo: keyof FormState, valor: unknown) =>
    setForm((p) => ({ ...p, [campo]: valor }))

  return (
    <Box>
      <PageHeader
        titulo="Bonificaciones"
        subtitulo="Gestión de bonificaciones por producto o descuento monetario"
        accionExtra={(<>
          <BotonImportarExcel {...importarBonificaciones} onCargado={() => void cargar()} />
          <BotonExcel
            nombre="Bonificaciones"
            filas={(p) => getBonificaciones({ ...p, busqueda })}
            columnas={[
              { titulo: 'Nombre', valor: (x) => x.nombre },
              { titulo: 'Tipo', valor: (x) => labelTipoBon(x.tipoBonificacion) },
              { titulo: 'Cantidad mínima', valor: (x) => x.cantidadMinima },
              { titulo: 'Desde', valor: (x) => x.fechaDesde, tipo: 'fecha' },
              { titulo: 'Hasta', valor: (x) => x.fechaHasta, tipo: 'fecha' },
              { titulo: 'Aplica a', valor: (x) => labelAplica(x.aplicarA) },
              { titulo: 'Veces usado', valor: (x) => x.vecesUsado },
              { titulo: 'Límite de uso', valor: (x) => x.limiteUso },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        </>)}
        labelBoton="Nueva bonificación"
        onAgregar={abrirNuevo}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por nombre de bonificación..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Cantidad mínima</TableCell>
                <TableCell>Vigencia</TableCell>
                <TableCell>Aplica a</TableCell>
                <TableCell>Usos</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={8} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay bonificaciones registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((b) => (
                  <TableRow key={b.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{b.nombre}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={labelTipoBon(b.tipoBonificacion)}
                        size="small"
                        color={b.tipoBonificacion === 'P' ? 'primary' : 'secondary'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{b.cantidadMinima}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{b.fechaDesde}</Typography>
                      <Typography variant="caption" color="text.secondary">hasta {b.fechaHasta}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={labelAplica(b.aplicarA)} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {b.vecesUsado}{b.limiteUso != null ? ` / ${b.limiteUso}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell><EstadoChip activo={b.activo} /></TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Editar">
                          <IconButton size="small" onClick={() => abrirEditar(b.id)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={b.activo ? 'Desactivar' : 'Activar'}>
                          <IconButton
                            size="small"
                            color={b.activo ? 'error' : 'success'}
                            onClick={() => handleToggle(b)}
                          >
                            {b.activo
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
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Editar bonificación' : 'Nueva bonificación'}</DialogTitle>
        <DialogContent dividers>
          {errorForm && <Alert severity="error" sx={{ mb: 2 }}>{errorForm}</Alert>}
          <Grid container spacing={2}>
            {/* Nombre */}
            <Grid item xs={12}>
              <TextField
                label="Nombre *"
                fullWidth
                value={form.nombre}
                onChange={(e) => set('nombre', e.target.value)}
              />
            </Grid>

            {/* Tipo — solo al crear */}
            {!editId && (
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  label="Tipo de bonificación *"
                  fullWidth
                  value={form.tipoBonificacion}
                  onChange={(e) => set('tipoBonificacion', e.target.value)}
                >
                  <MenuItem value="P">Producto gratis</MenuItem>
                  <MenuItem value="M">Rebate monetario</MenuItem>
                </TextField>
              </Grid>
            )}

            {/* Campos según tipo — solo al crear */}
            {!editId && form.tipoBonificacion === 'P' && (
              <>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Producto a bonificar *"
                    fullWidth
                    value={form.idProductoBonificacion}
                    onChange={(e) => set('idProductoBonificacion', e.target.value)}
                    disabled={cargandoCatalogos}
                  >
                    {productos.map((p) => (
                      <MenuItem key={p.id} value={p.id}>{p.descripcion}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Cantidad bonificación *"
                    type="number"
                    fullWidth
                    value={form.cantidadBonificacion}
                    onChange={(e) => set('cantidadBonificacion', e.target.value)}
                    inputProps={{ min: 0.01, step: 0.01 }}
                  />
                </Grid>
              </>
            )}

            {!editId && form.tipoBonificacion === 'M' && (
              <>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Es porcentaje *"
                    fullWidth
                    value={form.esPorcentaje ? 'true' : 'false'}
                    onChange={(e) => set('esPorcentaje', e.target.value === 'true')}
                  >
                    <MenuItem value="true">Sí (% sobre la operación)</MenuItem>
                    <MenuItem value="false">No (monto fijo S/)</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label={form.esPorcentaje ? 'Valor (%) *' : 'Valor (S/) *'}
                    type="number"
                    fullWidth
                    value={form.valorBonificacion}
                    onChange={(e) => set('valorBonificacion', e.target.value)}
                    inputProps={{ min: 0.01, step: form.esPorcentaje ? 1 : 0.01, max: form.esPorcentaje ? 100 : undefined }}
                  />
                </Grid>
              </>
            )}

            {/* Campos de edición para tipo M */}
            {editId && (
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Valor bonificación"
                  type="number"
                  fullWidth
                  value={form.valorBonificacion}
                  onChange={(e) => set('valorBonificacion', e.target.value)}
                  helperText="Solo aplica para tipo Rebate monetario"
                  inputProps={{ min: 0.01, step: 0.01 }}
                />
              </Grid>
            )}
            {editId && (
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Cantidad bonificación"
                  type="number"
                  fullWidth
                  value={form.cantidadBonificacion}
                  onChange={(e) => set('cantidadBonificacion', e.target.value)}
                  helperText="Solo aplica para tipo Producto gratis"
                  inputProps={{ min: 0.01, step: 0.01 }}
                />
              </Grid>
            )}

            {/* Cantidad mínima y unidad */}
            <Grid item xs={12} sm={6}>
              <TextField
                label="Cantidad mínima *"
                type="number"
                fullWidth
                value={form.cantidadMinima}
                onChange={(e) => set('cantidadMinima', e.target.value)}
                inputProps={{ min: 0.01, step: 0.01 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                label="Unidad de medida *"
                fullWidth
                value={form.idUnidadMedida}
                onChange={(e) => set('idUnidadMedida', e.target.value)}
                disabled={cargandoCatalogos || !!editId}
              >
                {unidades.map((u) => (
                  <MenuItem key={u.id} value={u.id}>{u.nombre} ({u.abreviatura})</MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Fechas */}
            <Grid item xs={12} sm={6}>
              <TextField
                label="Fecha inicio *"
                type="date"
                fullWidth
                value={form.fechaDesde}
                onChange={(e) => set('fechaDesde', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Fecha fin *"
                type="date"
                fullWidth
                value={form.fechaHasta}
                onChange={(e) => set('fechaHasta', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            {/* Límite de uso */}
            <Grid item xs={12} sm={6}>
              <TextField
                label="Límite de usos (opcional)"
                type="number"
                fullWidth
                value={form.limiteUso}
                onChange={(e) => set('limiteUso', e.target.value)}
                inputProps={{ min: 1 }}
                helperText="Dejar vacío para usos ilimitados"
              />
            </Grid>

            {/* AplicarA y selección — solo al crear */}
            {!editId && (
              <>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Aplica a *"
                    fullWidth
                    value={form.aplicarA}
                    onChange={(e) => set('aplicarA', e.target.value)}
                  >
                    <MenuItem value="P">Productos específicos</MenuItem>
                    <MenuItem value="C">Categorías específicas</MenuItem>
                  </TextField>
                </Grid>

                {form.aplicarA === 'P' && (
                  <Grid item xs={12}>
                    <Autocomplete
                      multiple
                      loading={cargandoCatalogos}
                      options={productos}
                      getOptionLabel={(o) => o.descripcion}
                      value={productos.filter((p) => form.idProductos.includes(p.id))}
                      onChange={(_, val) => set('idProductos', val.map((v) => v.id))}
                      renderTags={(val, getTagProps) =>
                        val.map((option, index) => (
                          <Chip label={option.descripcion} size="small" {...getTagProps({ index })} key={option.id} />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField {...params} label="Productos que activan la bonificación" />
                      )}
                    />
                  </Grid>
                )}

                {form.aplicarA === 'C' && (
                  <Grid item xs={12}>
                    <Autocomplete
                      multiple
                      loading={cargandoCatalogos}
                      options={categorias}
                      getOptionLabel={(o) => o.descripcion}
                      value={categorias.filter((c) => form.idCategorias.includes(c.id))}
                      onChange={(_, val) => set('idCategorias', val.map((v) => v.id))}
                      renderTags={(val, getTagProps) =>
                        val.map((option, index) => (
                          <Chip label={option.descripcion} size="small" {...getTagProps({ index })} key={option.id} />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField {...params} label="Categorías que activan la bonificación" />
                      )}
                    />
                  </Grid>
                )}
              </>
            )}

            {/* Edición: mostrar listas (solo lectura) */}
            {editId && (
              <>
                {form.aplicarA === 'P' && (
                  <Grid item xs={12}>
                    <Autocomplete
                      multiple
                      loading={cargandoCatalogos}
                      options={productos}
                      getOptionLabel={(o) => o.descripcion}
                      value={productos.filter((p) => form.idProductos.includes(p.id))}
                      onChange={(_, val) => set('idProductos', val.map((v) => v.id))}
                      renderTags={(val, getTagProps) =>
                        val.map((option, index) => (
                          <Chip label={option.descripcion} size="small" {...getTagProps({ index })} key={option.id} />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField {...params} label="Productos que activan la bonificación" />
                      )}
                    />
                  </Grid>
                )}
                {form.aplicarA === 'C' && (
                  <Grid item xs={12}>
                    <Autocomplete
                      multiple
                      loading={cargandoCatalogos}
                      options={categorias}
                      getOptionLabel={(o) => o.descripcion}
                      value={categorias.filter((c) => form.idCategorias.includes(c.id))}
                      onChange={(_, val) => set('idCategorias', val.map((v) => v.id))}
                      renderTags={(val, getTagProps) =>
                        val.map((option, index) => (
                          <Chip label={option.descripcion} size="small" {...getTagProps({ index })} key={option.id} />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField {...params} label="Categorías que activan la bonificación" />
                      )}
                    />
                  </Grid>
                )}
              </>
            )}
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
