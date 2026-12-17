import { Box, Typography, Button } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'

interface Props {
  titulo: string
  subtitulo?: string
  labelBoton?: string
  onAgregar?: () => void
  accionExtra?: React.ReactNode
}

export default function PageHeader({ titulo, subtitulo, labelBoton, onAgregar, accionExtra }: Props) {
  return (
    <Box
      display="flex"
      alignItems={{ xs: 'flex-start', sm: 'center' }}
      flexDirection={{ xs: 'column', sm: 'row' }}
      justifyContent="space-between"
      gap={2}
      mb={3}
    >
      <Box>
        <Typography variant="h5" fontWeight={600} lineHeight={1.2}>
          {titulo}
        </Typography>
        {subtitulo && (
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            {subtitulo}
          </Typography>
        )}
      </Box>
      <Box display="flex" gap={1} alignItems="center">
        {accionExtra}
        {labelBoton && onAgregar && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onAgregar}
          >
            {labelBoton}
          </Button>
        )}
      </Box>
    </Box>
  )
}
