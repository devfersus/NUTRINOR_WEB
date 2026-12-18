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
  getEmpleados, getEmpleadoDetalle, registrarEmpleado, actualizarEmpleado,
  eliminarEmpleado, getRoles, restaurarEmpleado,
} from '../api/contactosApi'
import type { EmpleadoListadoDTO, RegistrarEmpleadoDTO, RolDTO } from '../interface/IContacto'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'

const INICIAL: RegistrarEmpleadoDTO = {
  nombres: '',
  apellidos: '',
  numeroDocumento: '',
  correo: '',
  telefono: '',
  direccion: '',
  idRol: 0,
}

export default function EmpleadoList() {
  const [data, setData] = useState<RespuestaPaginada<EmpleadoListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState<RegistrarEmpleadoDTO>(INICIAL)
  const [roles, setRoles] = useState<RolDTO[]>([])
  const [guardando, setGuardando] = useState(false)
  const [eliminarId, setEliminarId] = useState<number | null>(null)
  const [eliminando, setEliminando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getEmpleados({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar la lista de empleados.'))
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
      if (!roles.length) {
        const r = await getRoles()
        setRoles(r)
      }
      if (id) {
        const d = await getEmpleadoDetalle(id)
        setForm({
          nombres: d.nombres,
          apellidos: d.apellidos ?? '',
          numeroDocumento: d.numeroDocumento ?? '',
          correo: d.correo ?? '',
          telefono: d.telefono ?? '',
          direccion: d.direccion ?? '',
          idRol: d.idRol,
        })
      }
    } catch (e) {
      setError(mensajeError(e, 'No se pudieron cargar los datos del formulario.'))
    }
  }

  const set = (campo: keyof RegistrarEmpleadoDTO, valor: unknown) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  async function handleGuardar() {
    if (!form.nombres.trim()) {
      setError('El nombre es obligatorio.')
      return
    }
    if (!form.idRol) {
      setError('Debe seleccionar un rol.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      if (editId) await actualizarEmpleado(editId, form)
      else await registrarEmpleado(form)
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el empleado.'))
    } finally {
      setGuardando(false)
    }
  }

  async function handleRestaurar(id: number) {
    try {
      await restaurarEmpleado(id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo restaurar el empleado.'))
    }
  }

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarEmpleado(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar el empleado.'))
    } finally {
      setEliminando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Empleados"
        subtitulo="Gestión del personal de la empresa"
        accionExtra={(
          <BotonExcel
            nombre="Empleados"
            filas={(p) => getEmpleados({ ...p, busqueda })}
            columnas={[
              { titulo: 'Nombre completo', valor: (x) => x.nombreCompleto },
              { titulo: 'Documento', valor: (x) => x.numeroDocumento },
              { titulo: 'Teléfono', valor: (x) => x.telefono },
              { titulo: 'Correo', valor: (x) => x.correo },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        )}
        labelBoton="Nuevo empleado"
        onAgregar={() => abrirForm(null)}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por nombre, documento..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre completo</TableCell>
                <TableCell>Documento</TableCell>
                <TableCell>Teléfono</TableCell>
                <TableCell>Correo</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? (
              <ListSkeleton rows={8} cols={6} />
            ) : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No se encontraron empleados.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((emp) => (
                  <TableRow key={emp.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={500}>{emp.nombreCompleto}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{emp.numeroDocumento ?? '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{emp.telefono ?? '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{emp.correo ?? '—'}</Typography></TableCell>
                    <TableCell><EstadoChip activo={emp.activo} /></TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Editar">
                          <IconButton size="small" onClick={() => abrirForm(emp.id)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {emp.activo ? (
                          <Tooltip title="Eliminar">
                            <IconButton size="small" color="error" onClick={() => setEliminarId(emp.id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Restaurar">
                            <IconButton size="small" color="success" onClick={() => handleRestaurar(emp.id)}>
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
          <PaginacionTabla
            total={data.total}
            pagina={pagina}
            tamanoPagina={data.tamanoPagina}
            totalPaginas={data.totalPaginas}
            onChange={setPagina}
          />
        )}
      </Paper>

      {/* Modal Formulario */}
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editId ? 'Editar empleado' : 'Nuevo empleado'}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField label="Nombres *" fullWidth value={form.nombres}
                onChange={(e) => set('nombres', e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Apellidos" fullWidth value={form.apellidos ?? ''}
                onChange={(e) => set('apellidos', e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Número de documento" fullWidth value={form.numeroDocumento ?? ''}
                onChange={(e) => set('numeroDocumento', e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select label="Rol *" fullWidth value={form.idRol || ''}
                onChange={(e) => set('idRol', Number(e.target.value))}>
                {roles.map((r) => (
                  <MenuItem key={r.id} value={r.id}>{r.nombre}</MenuItem>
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

      <ConfirmarEliminar
        open={!!eliminarId}
        onConfirmar={handleEliminar}
        onCancelar={() => setEliminarId(null)}
        cargando={eliminando}
      />
    </Box>
  )
}
