import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Typography,
} from '@mui/material'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'

interface Props {
  open: boolean
  titulo?: string
  mensaje?: string
  onConfirmar: () => void
  onCancelar: () => void
  cargando?: boolean
}

export default function ConfirmarEliminar({
  open, titulo = 'Eliminar registro', mensaje = '¿Estás seguro de que deseas eliminar este registro?',
  onConfirmar, onCancelar, cargando,
}: Props) {
  return (
    <Dialog open={open} onClose={onCancelar} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <WarningAmberIcon color="warning" />
        {titulo}
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {mensaje}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancelar} variant="outlined" disabled={cargando}>
          Cancelar
        </Button>
        <Button onClick={onConfirmar} variant="contained" color="error" disabled={cargando}>
          {cargando ? 'Eliminando...' : 'Eliminar'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
