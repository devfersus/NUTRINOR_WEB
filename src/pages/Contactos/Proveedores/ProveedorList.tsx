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
import { textoActivo } from '../../../shared/utils/excel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import ConfirmarEliminar from '../../../shared/components/ConfirmarEliminar'

import {
  getProveedores, getProveedorDetalle, registrarProveedor, actualizarProveedor,
  eliminarProveedor, getTiposDocumento, getCategoriasProveedor, restaurarProveedor,
} from '../api/contactosApi'
import type {
  ProveedorListadoDTO, RegistrarProveedorDTO,
  TipoDocumentoDTO, CategoriaProveedorDTO,
} from '../interface/IContacto'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'

const INICIAL: RegistrarProveedorDTO = {
  razonSocial: '',
  idTipoDocumento: 1,
  numeroDocumento: '',
  correo: '',
  telefono: '',
  direccion: '',
  referencia: '',
}

export default function ProveedorList() {
  const [data, setData] = useState<RespuestaPaginada<ProveedorListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState<RegistrarProveedorDTO>(INICIAL)
  const [tiposDocs, setTiposDocs] = useState<TipoDocumentoDTO[]>([])
  const [categorias, setCategorias] = useState<CategoriaProveedorDTO[]>([])
  const [guardando, setGuardando] = useState(false)
  const [eliminarId, setEliminarId] = useState<number | null>(null)
  const [eliminando, setEliminando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getProveedores({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar la lista de proveedores.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function abrirForm(id: number | null) {
    setEditId(id)
    setForm(INICIAL)
    setFormOpen(true)
    try {
      if (!tiposDocs.length) {
        const [docs, cats] = await Promise.all([getTiposDocumento(), getCategoriasProveedor()])
        setTiposDocs(docs)
        setCategorias(cats)
      }
      if (id) {
        const d = await getProveedorDetalle(id)
        setForm({
          razonSocial: d.razonSocial,
          idTipoDocumento: d.idTipoDocumento,
          numeroDocumento: d.numeroDocumento ?? '',
          correo: d.correo ?? '',
          telefono: d.telefono ?? '',
          direccion: d.direccion ?? '',
          idCategoriaProveedor: d.idCategoriaProveedor ?? undefined,
        })
      }
    } catch (e) {
      setError(mensajeError(e, 'No se pudieron cargar los datos del formulario.'))
    }
  }

  const set = (campo: keyof RegistrarProveedorDTO, valor: unknown) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  async function handleGuardar() {
    if (!form.razonSocial.trim() || !form.numeroDocumento?.trim()) {
      setError('Razón social y número de documento son obligatorios.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      if (editId) await actualizarProveedor(editId, form)
      else await registrarProveedor(form)
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el proveedor.'))
    } finally {
      setGuardando(false)
    }
  }

  async function handleRestaurar(id: number) {
    try {
      await restaurarProveedor(id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo restaurar el proveedor.'))
    }
  }

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarProveedor(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar el proveedor.'))
    } finally {
      setEliminando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Proveedores"
        subtitulo="Gestión de proveedores del negocio"
        accionExtra={(
          <BotonExcel
            nombre="Proveedores"
            filas={(p) => getProveedores({ ...p, busqueda })}
            columnas={[
              { titulo: 'Razón social', valor: (x) => x.razonSocial },
              { titulo: 'Documento', valor: (x) => x.numeroDocumento },
              { titulo: 'Teléfono', valor: (x) => x.telefono },
              { titulo: 'Correo', valor: (x) => x.correo },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        )}
        labelBoton="Nuevo proveedor"
        onAgregar={() => abrirForm(null)}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por nombre, RUC/DNI..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Razón social</TableCell>
                <TableCell>Documento</TableCell>
                <TableCell>Teléfono</TableCell>
                <TableCell>Correo</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={6} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No se encontraron proveedores.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((prov) => (
                  <TableRow key={prov.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={500}>{prov.razonSocial}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{prov.numeroDocumento ?? '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{prov.telefono ?? '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{prov.correo ?? '—'}</Typography></TableCell>
                    <TableCell><EstadoChip activo={prov.activo} /></TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Editar">
                          <IconButton size="small" onClick={() => abrirForm(prov.id)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {prov.activo ? (
                          <Tooltip title="Eliminar">
                            <IconButton size="small" color="error" onClick={() => setEliminarId(prov.id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Restaurar">
                            <IconButton size="small" color="success" onClick={() => handleRestaurar(prov.id)}>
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
        <DialogTitle>{editId ? 'Editar proveedor' : 'Nuevo proveedor'}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField label="Razón social *" fullWidth value={form.razonSocial}
                onChange={(e) => set('razonSocial', e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select label="Tipo de documento *" fullWidth value={form.idTipoDocumento}
                onChange={(e) => set('idTipoDocumento', Number(e.target.value))}>
                {tiposDocs.map((t) => (
                  <MenuItem key={t.id} value={t.id}>{t.nombre}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Número de documento *" fullWidth value={form.numeroDocumento ?? ''}
                onChange={(e) => set('numeroDocumento', e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select label="Categoría" fullWidth value={form.idCategoriaProveedor ?? ''}
                onChange={(e) => set('idCategoriaProveedor', Number(e.target.value) || undefined)}>
                <MenuItem value="">Sin categoría</MenuItem>
                {categorias.map((c) => (
                  <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Correo electrónico" type="email" fullWidth value={form.correo ?? ''}
                onChange={(e) => set('correo', e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Teléfono" fullWidth value={form.telefono ?? ''}
                onChange={(e) => set('telefono', e.target.value)} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Dirección" fullWidth value={form.direccion ?? ''}
                onChange={(e) => set('direccion', e.target.value)} />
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
