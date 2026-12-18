import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, CircularProgress,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BotonImportarExcel from '../../../shared/components/BotonImportarExcel'
import { textoActivo } from '../../../shared/utils/excel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'

import { getCategorias, registrarCategoria, actualizarCategoria } from '../api/inventarioApi'
import type { CategoriaDTO } from '../interface/IInventario'
import { mensajeError } from '../../../shared/api/errores'
import { importarCategorias } from '../importaciones'

export default function CategoriaList() {
  const [items, setItems] = useState<CategoriaDTO[]>([])
  const [filtrados, setFiltrados] = useState<CategoriaDTO[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [descripcion, setDescripcion] = useState('')
  const [editActivo, setEditActivo] = useState(true)
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const data = await getCategorias(true)
      setItems(data)
      setFiltrados(data)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las categorías.'))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { void cargar() }, [cargar])

  useEffect(() => {
    if (!busqueda) {
      setFiltrados(items)
    } else {
      setFiltrados(items.filter((c) =>
        c.descripcion.toLowerCase().includes(busqueda.toLowerCase()),
      ))
    }
  }, [busqueda, items])

  async function handleGuardar() {
    setGuardando(true)
    try {
      if (editId) await actualizarCategoria(editId, { descripcion, activo: editActivo })
      else await registrarCategoria({ descripcion })
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar la categoría.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Categorías de productos"
        subtitulo="Clasificación de productos e insumos"
        accionExtra={(<>
          <BotonImportarExcel {...importarCategorias} onCargado={() => void cargar()} />
          <BotonExcel
            nombre="Categorías de productos"
            filas={filtrados}
            columnas={[
              { titulo: 'Descripción', valor: (x) => x.descripcion },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        </>)}
        labelBoton="Nueva categoría"
        onAgregar={() => { setEditId(null); setDescripcion(''); setFormOpen(true) }}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla placeholder="Buscar categoría..." onBuscar={setBusqueda} />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Descripción</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={6} cols={3} /> : (
              <TableBody>
                {filtrados.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay categorías registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {filtrados.map((cat) => (
                  <TableRow key={cat.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={500}>{cat.descripcion}</Typography></TableCell>
                    <TableCell><EstadoChip activo={cat.activo} /></TableCell>
                    <TableCell align="center">
                      <Tooltip title="Editar">
                        <IconButton size="small" onClick={() => {
                          setEditId(cat.id)
                          setDescripcion(cat.descripcion)
                          setEditActivo(cat.activo)
                          setFormOpen(true)
                        }}>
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

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField label="Descripción *" fullWidth value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)} autoFocus />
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
