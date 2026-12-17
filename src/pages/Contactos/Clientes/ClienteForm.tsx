import { useState, useEffect } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Grid, MenuItem, CircularProgress, Alert,
} from '@mui/material'
import {
  getClienteDetalle, registrarCliente, actualizarCliente,
  getTiposDocumento, getCategoriasCliente,
} from '../api/contactosApi'
import type { RegistrarClienteDTO, TipoDocumentoDTO, CategoriaClienteDTO } from '../interface/IContacto'
import { mensajeError } from '../../../shared/api/errores'

interface Props {
  open: boolean
  id: number | null
  onClose: () => void
  onGuardado: () => void
}

const INICIAL: RegistrarClienteDTO = {
  nombreCompleto: '',
  idTipoDocumento: 1,
  numeroDocumento: '',
  tipoCliente: '2',
  correo: '',
  telefono: '',
  direccion: '',
  referencia: '',
  ubigeo: '',
  idCategoriaCliente: undefined,
  lineaCredito: 0,
}

export default function ClienteForm({ open, id, onClose, onGuardado }: Props) {
  const [form, setForm] = useState<RegistrarClienteDTO>(INICIAL)
  const [tiposDocs, setTiposDocs] = useState<TipoDocumentoDTO[]>([])
  const [categorias, setCategorias] = useState<CategoriaClienteDTO[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    void getTiposDocumento().then(setTiposDocs)
    void getCategoriasCliente().then(setCategorias)

    if (id) {
      void getClienteDetalle(id)
        .then((d) => {
          setForm({
            nombreCompleto: d.nombreCompleto,
            idTipoDocumento: d.idTipoDocumento,
            numeroDocumento: d.numeroDocumento ?? '',
            tipoCliente: d.tipoCliente,
            correo: d.correo ?? '',
            telefono: d.telefono ?? '',
            direccion: d.direccion ?? '',
            referencia: d.referencia ?? '',
            ubigeo: d.ubigeo ?? '',
            idCategoriaCliente: d.idCategoriaCliente ?? undefined,
            lineaCredito: d.lineaCredito ?? 0,
          })
        })
        .catch(() => setError('No se pudo cargar el cliente.'))
    } else {
      setForm(INICIAL)
    }
  }, [open, id])

  const set = (campo: keyof RegistrarClienteDTO, valor: unknown) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  async function handleGuardar() {
    if (!form.nombreCompleto.trim() || !form.numeroDocumento.trim()) {
      setError('Nombre completo y número de documento son obligatorios.')
      return
    }
    setCargando(true)
    setError(null)
    try {
      if (id) {
        await actualizarCliente(id, form)
      } else {
        await registrarCliente(form)
      }
      onGuardado()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el cliente. Verifica los datos ingresados.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{id ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              label="Nombre completo *"
              fullWidth
              value={form.nombreCompleto}
              onChange={(e) => set('nombreCompleto', e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              label="Tipo de documento *"
              fullWidth
              value={form.idTipoDocumento}
              onChange={(e) => set('idTipoDocumento', Number(e.target.value))}
            >
              {tiposDocs.map((t) => (
                <MenuItem key={t.id} value={t.id}>{t.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Número de documento *"
              fullWidth
              value={form.numeroDocumento}
              onChange={(e) => set('numeroDocumento', e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              label="Tipo de cliente"
              fullWidth
              value={form.tipoCliente}
              onChange={(e) => set('tipoCliente', e.target.value)}
            >
              <MenuItem value="1">Jurídico</MenuItem>
              <MenuItem value="2">Natural</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              label="Categoría"
              fullWidth
              value={form.idCategoriaCliente ?? ''}
              onChange={(e) => set('idCategoriaCliente', Number(e.target.value) || undefined)}
            >
              <MenuItem value="">Sin categoría</MenuItem>
              {categorias.map((c) => (
                <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Correo electrónico"
              type="email"
              fullWidth
              value={form.correo}
              onChange={(e) => set('correo', e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Teléfono"
              fullWidth
              value={form.telefono}
              onChange={(e) => set('telefono', e.target.value)}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Dirección"
              fullWidth
              value={form.direccion}
              onChange={(e) => set('direccion', e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Referencia"
              fullWidth
              value={form.referencia}
              onChange={(e) => set('referencia', e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Línea de crédito (S/)"
              type="number"
              fullWidth
              value={form.lineaCredito}
              onChange={(e) => set('lineaCredito', Number(e.target.value))}
              inputProps={{ min: 0, step: 100 }}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} variant="outlined" disabled={cargando}>Cancelar</Button>
        <Button onClick={handleGuardar} variant="contained" disabled={cargando}>
          {cargando ? <CircularProgress size={20} color="inherit" /> : (id ? 'Actualizar' : 'Guardar')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
