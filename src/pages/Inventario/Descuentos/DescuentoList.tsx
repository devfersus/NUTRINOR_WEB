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

import {
  getDescuentos, getDescuentoDetalle, crearDescuento, actualizarDescuento,
  activarDescuento, desactivarDescuento,
  getProductosActivos, getCategorias,
} from '../api/inventarioApi'
import type {
  DescuentoListadoDTO, ProductoListadoDTO, CategoriaDTO,
} from '../interface/IInventario'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { importarDescuentos } from '../importaciones'
import { fechaISO, hoyISO } from '../../../shared/utils/fechas'

const hoy = hoyISO()
const enUnMes = fechaISO(new Date(Date.now() + 30 * 86400000))

interface FormState {
  tipoValor: string
  valor: number
  fechaDesde: string
  fechaHasta: string
  limiteUso: string
  aplicarA: string
  idProductos: number[]
  idCategorias: number[]
}

const INICIAL: FormState = {
  tipoValor: 'P',
  valor: 0,
  fechaDesde: hoy,
  fechaHasta: enUnMes,
  limiteUso: '',
  aplicarA: 'P',
  idProductos: [],
  idCategorias: [],
}

function labelTipo(t: string) {
  return t === 'P' ? 'Porcentaje (%)' : 'Monto (S/)'
}
function labelAplica(a: string) {
  return a === 'P' ? 'Productos' : 'Categorías'
}
function formatValor(tipo: string, valor: number) {
  return tipo === 'P' ? `${valor}%` : `S/ ${valor.toFixed(2)}`
}

export default function DescuentoList() {
  const [data, setData] = useState<RespuestaPaginada<DescuentoListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(INICIAL)
  const [guardando, setGuardando] = useState(false)

  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [categorias, setCategorias] = useState<CategoriaDTO[]>([])
  const [cargandoCatalogos, setCargandoCatalogos] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setData(await getDescuentos({ pagina, tamanoPagina: 20 }))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los descuentos.'))
    } finally {
      setCargando(false)
    }
  }, [pagina])

  useEffect(() => { void cargar() }, [cargar])

  async function abrirNuevo() {
    setEditId(null)
    setForm(INICIAL)
    setFormOpen(true)
    await cargarCatalogos()
  }

  async function abrirEditar(id: number) {
    setEditId(id)
    setFormOpen(true)
    await cargarCatalogos()
    try {
      const d = await getDescuentoDetalle(id)
      setForm({
        tipoValor: d.tipoValor,
        valor: d.valor,
        fechaDesde: d.fechaDesde,
        fechaHasta: d.fechaHasta,
        limiteUso: d.limiteUso != null ? String(d.limiteUso) : '',
        aplicarA: d.aplicarA,
        idProductos: d.idProductos,
        idCategorias: d.idCategorias,
      })
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar el detalle del descuento.'))
    }
  }

  async function cargarCatalogos() {
    if (productos.length && categorias.length) return
    setCargandoCatalogos(true)
    try {
      const [prods, cats] = await Promise.all([getProductosActivos(), getCategorias()])
      setProductos(prods)
      setCategorias(cats)
    } catch {
      // No bloquear el modal si falla
    } finally {
      setCargandoCatalogos(false)
    }
  }

  async function handleGuardar() {
    if (form.valor <= 0) { setError('El valor del descuento debe ser mayor a 0.'); return }
    if (!form.fechaDesde || !form.fechaHasta) { setError('Las fechas son obligatorias.'); return }
    if (form.fechaHasta < form.fechaDesde) { setError('La fecha fin no puede ser anterior a la fecha inicio.'); return }

    setGuardando(true)
    setError(null)
    try {
      const limiteUso = form.limiteUso ? Number(form.limiteUso) : null
      if (editId) {
        await actualizarDescuento(editId, {
          tipoValor: form.tipoValor,
          valor: form.valor,
          fechaDesde: form.fechaDesde,
          fechaHasta: form.fechaHasta,
          limiteUso,
        })
      } else {
        await crearDescuento({
          tipoValor: form.tipoValor,
          valor: form.valor,
          fechaDesde: form.fechaDesde,
          fechaHasta: form.fechaHasta,
          limiteUso,
          aplicarA: form.aplicarA,
          idProductos: form.aplicarA === 'P' ? form.idProductos : [],
          idCategorias: form.aplicarA === 'C' ? form.idCategorias : [],
        })
      }
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el descuento.'))
    } finally {
      setGuardando(false)
    }
  }

  async function handleToggle(item: DescuentoListadoDTO) {
    try {
      if (item.activo) await desactivarDescuento(item.id)
      else await activarDescuento(item.id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cambiar el estado del descuento.'))
    }
  }

  const set = (campo: keyof FormState, valor: unknown) =>
    setForm((p) => ({ ...p, [campo]: valor }))

  return (
    <Box>
      <PageHeader
        titulo="Descuentos"
        subtitulo="Gestión de descuentos por porcentaje o monto para productos y categorías"
        accionExtra={(<>
          <BotonImportarExcel {...importarDescuentos} onCargado={() => void cargar()} />
          <BotonExcel
            nombre="Descuentos"
            filas={(p) => getDescuentos({ ...p })}
            columnas={[
              { titulo: 'Tipo', valor: (x) => labelTipo(x.tipoValor) },
              { titulo: 'Valor', valor: (x) => x.valor },
              { titulo: 'Desde', valor: (x) => x.fechaDesde, tipo: 'fecha' },
              { titulo: 'Hasta', valor: (x) => x.fechaHasta, tipo: 'fecha' },
              { titulo: 'Aplica a', valor: (x) => labelAplica(x.aplicarA) },
              { titulo: 'Veces usado', valor: (x) => x.vecesUsado },
              { titulo: 'Límite de uso', valor: (x) => x.limiteUso },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        </>)}
        labelBoton="Nuevo descuento"
        onAgregar={abrirNuevo}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Tipo / Valor</TableCell>
                <TableCell>Vigencia</TableCell>
                <TableCell>Aplica a</TableCell>
                <TableCell>Usos</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={6} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay descuentos registrados.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((d) => (
                  <TableRow key={d.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{formatValor(d.tipoValor, d.valor)}</Typography>
                      <Typography variant="caption" color="text.secondary">{labelTipo(d.tipoValor)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{d.fechaDesde}</Typography>
                      <Typography variant="caption" color="text.secondary">hasta {d.fechaHasta}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={labelAplica(d.aplicarA)} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {d.vecesUsado}{d.limiteUso != null ? ` / ${d.limiteUso}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell><EstadoChip activo={d.activo} /></TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Editar">
                          <IconButton size="small" onClick={() => abrirEditar(d.id)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={d.activo ? 'Desactivar' : 'Activar'}>
                          <IconButton
                            size="small"
                            color={d.activo ? 'error' : 'success'}
                            onClick={() => handleToggle(d)}
                          >
                            {d.activo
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

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Editar descuento' : 'Nuevo descuento'}</DialogTitle>
        <DialogContent dividers>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                label="Tipo de descuento *"
                fullWidth
                value={form.tipoValor}
                onChange={(e) => set('tipoValor', e.target.value)}
              >
                <MenuItem value="P">Porcentaje (%)</MenuItem>
                <MenuItem value="M">Monto (S/)</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label={form.tipoValor === 'P' ? 'Valor (%) *' : 'Valor (S/) *'}
                type="number"
                fullWidth
                value={form.valor}
                onChange={(e) => set('valor', Number(e.target.value))}
                inputProps={{ min: 0, step: form.tipoValor === 'P' ? 1 : 0.01 }}
              />
            </Grid>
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

            {/* AplicarA y selección solo al crear */}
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
                    <MenuItem value="P">Productos</MenuItem>
                    <MenuItem value="C">Categorías</MenuItem>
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
                        <TextField {...params} label="Productos" helperText="Selecciona los productos que aplica el descuento" />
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
                        <TextField {...params} label="Categorías" helperText="Selecciona las categorías que aplica el descuento" />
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
