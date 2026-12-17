import { TextField, InputAdornment } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { useState } from 'react'

interface Props {
  placeholder?: string
  onBuscar: (texto: string) => void
  delay?: number
}

export default function BuscadorTabla({ placeholder = 'Buscar...', onBuscar, delay = 400 }: Props) {
  const [valor, setValor] = useState('')
  let timer: ReturnType<typeof setTimeout>

  const handleChange = (texto: string) => {
    setValor(texto)
    clearTimeout(timer)
    timer = setTimeout(() => onBuscar(texto), delay)
  }

  return (
    <TextField
      value={valor}
      onChange={(e) => handleChange(e.target.value)}
      placeholder={placeholder}
      size="small"
      sx={{ minWidth: 260 }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </InputAdornment>
        ),
      }}
    />
  )
}
