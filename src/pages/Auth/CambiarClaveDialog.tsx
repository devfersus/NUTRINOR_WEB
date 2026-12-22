import { useState, type FormEvent } from 'react'
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material'

import CampoClave from './CampoClave'
import { cambiarClaveAction } from './api/authApi'
import { mensajeError } from '../../shared/api/errores'

export default function CambiarClaveDialog({ onClose }: { onClose: () => void }) {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [listo, setListo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (nueva !== repetida) { setError('Las contraseñas nuevas no coinciden.'); return }
    setGuardando(true)
    setError(null)
    try {
      await cambiarClaveAction(actual, nueva)
      setListo(true)
    } catch (err) {
      setError(mensajeError(err, 'No se pudo cambiar la contraseña.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Cambiar contraseña</DialogTitle>
        <DialogContent dividers>
          {listo ? <Alert severity="success">Tu contraseña se cambió.</Alert> : (
            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              <CampoClave label="Contraseña actual" value={actual} onChange={setActual} autoComplete="current-password" autoFocus />
              <CampoClave label="Contraseña nueva" value={nueva} onChange={setNueva} autoComplete="new-password" helperText="Mínimo 8 caracteres" />
              <CampoClave label="Repite la contraseña nueva" value={repetida} onChange={setRepetida} autoComplete="new-password" />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} variant="outlined" disabled={guardando}>{listo ? 'Cerrar' : 'Cancelar'}</Button>
          {!listo && (
            <Button type="submit" variant="contained" disabled={guardando || !actual || !nueva}>
              {guardando ? <CircularProgress size={20} color="inherit" /> : 'Guardar'}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  )
}
