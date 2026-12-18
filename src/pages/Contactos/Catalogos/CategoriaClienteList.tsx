import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Tooltip, Typography, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, CircularProgress, MenuItem, Chip,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import AddIcon from '@mui/icons-material/Add'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import { textoActivo } from '../../../shared/utils/excel'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'

import {
  getCategoriasCliente, crearCategoriaCliente, actualizarCategoriaCliente,
} from '../api/contactosApi'
import type { CategoriaClienteDTO } from '../interface/IContacto'
import { mensajeError } from '../../../shared/api/errores'

interface FormState {
  nombre: string
  idPadre: number | null
  activo: boolean
}

const INICIAL: FormState = { nombre: '', idPadre: null, activo: true }

export default function CategoriaClienteList() {
  const [items, setItems] = useState<CategoriaClienteDTO[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<CategoriaClienteDTO | null>(null)
  const [form, setForm] = useState<FormState>(INICIAL)
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setItems(await getCategoriasCliente())
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las categorías de cliente.'))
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

  function abrirEditar(item: CategoriaClienteDTO) {
    setEditItem(item)
    setForm({ nombre: item.nombre, idPadre: item.idPadre, activo: item.activo })
    setFormOpen(true)
  }

  async function handleGuardar() {
    if (!form.nombre.trim()) { setError('El nombre es obligatorio.'); return }
    setGuardando(true)
    setError(null)
    try {
      if (editItem) {
        await actualizarCategoriaCliente(editItem.id, {
          nombre: form.nombre,
          idPadre: form.idPadre,
          activo: form.activo,
        })
      } else {
        await crearCategoriaCliente({ nombre: form.nombre, idPadre: form.idPadre })
      }
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar la categoría.'))
    } finally {
      setGuardando(false)
    }
  }

  // Solo categorías raíz (sin padre) como opciones para el selector
  const raices = items.filter((i) => i.idPadre === null)

  const getNombrePadre = (idPadre: number | null) =>
    idPadre ? (items.find((i) => i.id === idPadre)?.nombre ?? '—') : null

  return (
    <Box>
      <PageHeader
        titulo="Categorías de Cliente"
        subtitulo="Gestión de categorías y subcategorías para clasificar clientes"
        accionExtra={(
          <BotonExcel
            nombre="Categorías de cliente"
            filas={items}
            columnas={[
              { titulo: 'Nombre', valor: (x) => x.nombre },
              { titulo: 'Categoría padre', valor: (x) => getNombrePadre(x.idPadre) },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        )}
        labelBoton="Nueva categoría"
        onAgregar={abrirNuevo}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Categoría padre</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={6} cols={4} /> : (
              <TableBody>
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay categorías registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {items.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={1}>
                        {item.idPadre && (
                          <Box width={16} height={2} bgcolor="divider" ml={1} flexShrink={0} />
                        )}
                        <Typography variant="body2" fontWeight={item.idPadre ? 400 : 600}>
                          {item.nombre}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {getNombrePadre(item.idPadre) ? (
                        <Chip label={getNombrePadre(item.idPadre)} size="small" variant="outlined" />
                      ) : (
                        <Typography variant="body2" color="text.secondary">—</Typography>
                      )}
                    </TableCell>
                    <TableCell><EstadoChip activo={item.activo} /></TableCell>
                    <TableCell align="center">
                      <Tooltip title="Editar">
                        <IconButton size="small" onClick={() => abrirEditar(item)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {item.idPadre === null && (
                        <Tooltip title="Agregar subcategoría">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => {
                              setEditItem(null)
                              setForm({ nombre: '', idPadre: item.id, activo: true })
                              setFormOpen(true)
                            }}
                          >
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editItem ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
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
                select
                label="Categoría padre (opcional)"
                fullWidth
                value={form.idPadre ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, idPadre: Number(e.target.value) || null }))}
              >
                <MenuItem value="">Sin padre (categoría raíz)</MenuItem>
                {raices
                  .filter((r) => !editItem || r.id !== editItem.id)
                  .map((r) => (
                    <MenuItem key={r.id} value={r.id}>{r.nombre}</MenuItem>
                  ))}
              </TextField>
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
