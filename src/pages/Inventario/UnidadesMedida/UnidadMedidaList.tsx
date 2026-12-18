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

import { getUnidadesMedida, registrarUnidadMedida, actualizarUnidadMedida } from '../api/inventarioApi'
import type { UnidadMedidaDTO } from '../interface/IInventario'
import { mensajeError } from '../../../shared/api/errores'
import { importarUnidades } from '../importaciones'

interface FormState {
  nombre: string
  abreviatura: string
  idUnidadSunat: string
  activo: boolean
}

const INICIAL: FormState = { nombre: '', abreviatura: '', idUnidadSunat: '', activo: true }

export default function UnidadMedidaList() {
  const [items, setItems] = useState<UnidadMedidaDTO[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<UnidadMedidaDTO | null>(null)
  const [form, setForm] = useState<FormState>(INICIAL)
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setItems(await getUnidadesMedida(true))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las unidades de medida.'))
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

  function abrirEditar(item: UnidadMedidaDTO) {
    setEditItem(item)
    setForm({
      nombre: item.nombre,
      abreviatura: item.abreviatura,
      idUnidadSunat: item.idUnidadSunat ?? '',
      activo: item.activo,
    })
    setFormOpen(true)
  }

  async function handleGuardar() {
    if (!form.nombre.trim()) { setError('El nombre es obligatorio.'); return }
    if (!form.abreviatura.trim()) { setError('La abreviatura es obligatoria.'); return }
    setGuardando(true)
    setError(null)
    try {
      if (editItem) {
        await actualizarUnidadMedida(editItem.id, {
          nombre: form.nombre,
          abreviatura: form.abreviatura,
          idUnidadSunat: form.idUnidadSunat.trim() || null,
          activo: form.activo,
        })
      } else {
        await registrarUnidadMedida({
          nombre: form.nombre,
          abreviatura: form.abreviatura,
          idUnidadSunat: form.idUnidadSunat.trim() || undefined,
        })
      }
      setFormOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar la unidad de medida.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Unidades de Medida"
        subtitulo="Gestión de unidades de medida para productos"
        accionExtra={(<>
          <BotonImportarExcel {...importarUnidades} onCargado={() => void cargar()} />
          <BotonExcel
            nombre="Unidades de medida"
            filas={items}
            columnas={[
              { titulo: 'Nombre', valor: (x) => x.nombre },
              { titulo: 'Abreviatura', valor: (x) => x.abreviatura },
              { titulo: 'Código SUNAT', valor: (x) => x.idUnidadSunat },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        </>)}
        labelBoton="Nueva unidad"
        onAgregar={abrirNuevo}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Abreviatura</TableCell>
                <TableCell>Código SUNAT</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={6} cols={5} /> : (
              <TableBody>
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay unidades de medida registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {items.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{item.nombre}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace">{item.abreviatura}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color={item.idUnidadSunat ? 'text.primary' : 'text.secondary'}>
                        {item.idUnidadSunat ?? '—'}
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
        <DialogTitle>{editItem ? 'Editar unidad de medida' : 'Nueva unidad de medida'}</DialogTitle>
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
                label="Abreviatura *"
                fullWidth
                value={form.abreviatura}
                onChange={(e) => setForm((p) => ({ ...p, abreviatura: e.target.value.slice(0, 5) }))}
                inputProps={{ maxLength: 5 }}
                helperText="Máximo 5 caracteres"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Código SUNAT (opcional)"
                fullWidth
                value={form.idUnidadSunat}
                onChange={(e) => setForm((p) => ({ ...p, idUnidadSunat: e.target.value }))}
                helperText="Ej: KGM, NIU, ZZ"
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
