import { useState } from 'react'
import { IconButton, InputAdornment, TextField } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'

interface Props {
  label: string
  value: string
  onChange: (valor: string) => void
  autoComplete: 'current-password' | 'new-password'
  autoFocus?: boolean
  helperText?: string
}

/** Campo de contraseña con botón para verla. */
export default function CampoClave({ label, value, onChange, autoComplete, autoFocus, helperText }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <TextField
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoComplete={autoComplete}
      autoFocus={autoFocus}
      helperText={helperText}
      fullWidth
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <LockOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </InputAdornment>
        ),
        endAdornment: (
          <InputAdornment position="end">
            <IconButton
              size="small" edge="end" onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {visible ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
            </IconButton>
          </InputAdornment>
        ),
      }}
    />
  )
}
