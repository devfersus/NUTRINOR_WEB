import { Chip } from '@mui/material'

interface Props {
  activo: boolean
  labelActivo?: string
  labelInactivo?: string
}

export default function EstadoChip({
  activo,
  labelActivo = 'Activo',
  labelInactivo = 'Inactivo',
}: Props) {
  return (
    <Chip
      label={activo ? labelActivo : labelInactivo}
      size="small"
      color={activo ? 'success' : 'default'}
      variant="outlined"
      sx={{ fontWeight: 500, fontSize: 12 }}
    />
  )
}
