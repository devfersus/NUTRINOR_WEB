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
import BotonImportarExcel from '../../../shared/components/BotonImportarExcel'
import { textoActivo } from '../../../shared/utils/excel'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'

import { getAlmacenes, registrarAlmacen, actualizarAlmacen } from '../api/inventarioApi'
import type { AlmacenDTO } from '../interface/IInventario'
import { mensajeError } from '../../../shared/api/errores'
import { invalidarNombres } from '../../../shared/hooks/useNombres'
import { importarAlmacenes } from '../importaciones'

interface FormState {
  nombre: string
  ubicacion: string
  activo: boolean
}

const INICIAL: FormState = { nombre: '', ubicacion: '', activo: true }

export default function AlmacenList() {
  const [items, setItems] = useState<AlmacenDTO[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<AlmacenDTO | null>(null)
  const [form, setForm] = useState<FormState>(INICIAL)
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setItems(await getAlmacenes(true))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los almacenes.'))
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

  function abrirEditar(item: AlmacenDTO) {
    setEditItem(item)
    setForm({ nombre: item.nombre, ubicacion: item.ubicacion ?? '', activo: item.activo })
    setFormOpen(true)
  }

  async function handleGuardar() {
    if (!form.nombre.trim()) { setError('El nombre es obligatorio.'); return }
    setGuardando(true)
    setError(null)
    try {
      if (editItem) {
        await actualizarAlmacen(editItem.id, {
          nombre: form.nombre,
          ubicacion: form.ubicacion.trim() || null,
          activo: form.activo,
        })
      } else {
        await registrarAlmacen({
          nombre: form.nombre,
          ubicacion: form.ubicacion.trim() || undefined,
        })
      }
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el almacén.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Almacenes"
        subtitulo="Gestión de almacenes y ubicaciones de inventario"
        accionExtra={(<>
          <BotonImportarExcel {...importarAlmacenes} onCargado={() => { invalidarNombres('almacenes'); void cargar() }} />
          <BotonExcel
            nombre="Almacenes"
            filas={items}
            columnas={[
              { titulo: 'Nombre', valor: (x) => x.nombre },
              { titulo: 'Ubicación', valor: (x) => x.ubicacion },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        </>)}
        labelBoton="Nuevo almacén"
        onAgregar={abrirNuevo}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Ubicación</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={6} cols={4} /> : (
              <TableBody>
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay almacenes registrados.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {items.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{item.nombre}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color={item.ubicacion ? 'text.primary' : 'text.secondary'}>
                        {item.ubicacion ?? '—'}
                      </Typography>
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
        <DialogTitle>{editItem ? 'Editar almacén' : 'Nuevo almacén'}</DialogTitle>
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
            <Grid item xs={12}>
              <TextField
                label="Ubicación (opcional)"
                fullWidth
                value={form.ubicacion}
                onChange={(e) => setForm((p) => ({ ...p, ubicacion: e.target.value }))}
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
