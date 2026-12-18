import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Tooltip, Typography, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, CircularProgress, MenuItem,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import { textoActivo } from '../../../shared/utils/excel'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'

import { getRoles, crearRol, actualizarRol } from '../api/contactosApi'
import type { RolDTO } from '../interface/IContacto'
import { mensajeError } from '../../../shared/api/errores'

interface FormState {
  nombre: string
  activo: boolean
}

const INICIAL: FormState = { nombre: '', activo: true }

export default function RolList() {
  const [items, setItems] = useState<RolDTO[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<RolDTO | null>(null)
  const [form, setForm] = useState<FormState>(INICIAL)
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setItems(await getRoles())
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los roles.'))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { void cargar() }, [cargar])

  function abrirNuevo() {
    setEditItem(null)
    setForm(INICIAL)
    setFormOpen(true)
  }

  function abrirEditar(item: RolDTO) {
    setEditItem(item)
    setForm({ nombre: item.nombre, activo: item.activo })
    setFormOpen(true)
  }

  async function handleGuardar() {
    if (!form.nombre.trim()) { setError('El nombre es obligatorio.'); return }
    setGuardando(true)
    setError(null)
    try {
      if (editItem) {
        await actualizarRol(editItem.id, { nombre: form.nombre, activo: form.activo })
      } else {
        await crearRol({ nombre: form.nombre })
      }
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el rol.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Roles de Empleado"
        subtitulo="Gestión de roles para clasificar empleados"
        accionExtra={(
          <BotonExcel
            nombre="Roles de empleado"
            filas={items}
            columnas={[
              { titulo: 'Nombre', valor: (x) => x.nombre },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        )}
        labelBoton="Nuevo rol"
        onAgregar={abrirNuevo}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={6} cols={3} /> : (
              <TableBody>
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay roles registrados.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {items.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{item.nombre}</Typography>
                    </TableCell>
                    <TableCell><EstadoChip activo={item.activo} /></TableCell>
                    <TableCell align="center">
                      <Tooltip title="Editar">
                        <IconButton size="small" onClick={() => abrirEditar(item)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editItem ? 'Editar rol' : 'Nuevo rol'}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                label="Nombre *"
                fullWidth
                autoFocus
                value={form.nombre}
                onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
              />
            </Grid>
            {editItem && (
              <Grid item xs={12}>
                <TextField
                  select
                  label="Estado"
                  fullWidth
                  value={form.activo ? 'true' : 'false'}
                  onChange={(e) => setForm((p) => ({ ...p, activo: e.target.value === 'true' }))}
                >
                  <MenuItem value="true">Activo</MenuItem>
                  <MenuItem value="false">Inactivo</MenuItem>
                </TextField>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setFormOpen(false)} variant="outlined" disabled={guardando}>Cancelar</Button>
          <Button onClick={handleGuardar} variant="contained" disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : (editItem ? 'Actualizar' : 'Guardar')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
