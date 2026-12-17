import { Box, Typography, Pagination } from '@mui/material'

interface Props {
  total: number
  pagina: number
  tamanoPagina: number
  totalPaginas: number
  onChange: (pagina: number) => void
}

export default function PaginacionTabla({ total, pagina, tamanoPagina, totalPaginas, onChange }: Props) {
  const desde = (pagina - 1) * tamanoPagina + 1
  const hasta = Math.min(pagina * tamanoPagina, total)

  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      gap={2}
      px={2}
      py={1.5}
      borderTop="1px solid"
      borderColor="divider"
    >
      <Typography variant="body2" color="text.secondary">
        Mostrando {desde}–{hasta} de {total} registros
      </Typography>
      <Pagination
        count={totalPaginas}
        page={pagina}
        onChange={(_, p) => onChange(p)}
        color="primary"
        size="small"
        shape="rounded"
      />
    </Box>
  )
}
