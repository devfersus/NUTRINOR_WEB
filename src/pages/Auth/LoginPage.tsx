import { useState, type FormEvent } from 'react'
import {
  Box, Card, CardContent, TextField, Button,
  Typography, Alert, InputAdornment, CircularProgress,
} from '@mui/material'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import { useNavigate } from 'react-router-dom'
import CampoClave from './CampoClave'
import { loginAction } from './api/authApi'
import { mensajeError } from '../../shared/api/errores'

export default function LoginPage() {
  const navigate = useNavigate()
  const [nombreUsuario, setNombreUsuario] = useState('')
  const [clave, setClave] = useState('')
  // La contraseña es temporal: la persona elige la suya antes de entrar
  const [pedirNueva, setPedirNueva] = useState(false)
  const [claveNueva, setClaveNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!nombreUsuario.trim() || !clave) {
      setError('Ingresa tu usuario y tu contraseña.')
      return
    }
    if (pedirNueva && claveNueva !== repetida) {
      setError('Las contraseñas nuevas no coinciden.')
      return
    }
    setCargando(true)
    setError(null)
    try {
      const { token } = await loginAction({
        nombreUsuario: nombreUsuario.trim(), clave, claveNueva: pedirNueva ? claveNueva : undefined,
      })
      if (!token) {
        setPedirNueva(true)
        return
      }
      localStorage.setItem('token', token)
      navigate('/', { replace: true })
    } catch (e) {
      setError(mensajeError(e, 'No se pudo iniciar sesión.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <Box
      minHeight="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      bgcolor="background.default"
      p={2}
    >
      <Card sx={{ width: '100%', maxWidth: 400 }}>
        <CardContent sx={{ p: 4 }}>
          {/* Logo / Marca */}
          <Box textAlign="center" mb={4}>
            <Box
              display="inline-flex"
              alignItems="center"
              gap={1}
              mb={1}
            >
              <Box
                width={36}
                height={36}
                borderRadius="50%"
                bgcolor="primary.main"
                display="flex"
                alignItems="center"
                justifyContent="center"
              >
                <Typography variant="body2" fontWeight={700} color="white" fontSize={14}>
                  N
                </Typography>
              </Box>
              <Typography variant="h6" fontWeight={700} letterSpacing={-0.5}>
                NUTRINOR S.A.C.
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              {pedirNueva ? 'Tu contraseña es temporal: elige la tuya para entrar' : 'Inicia sesión para continuar'}
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={2}>
            <TextField
              label="Usuario"
              placeholder="Ingresa tu nombre de usuario"
              value={nombreUsuario}
              onChange={(e) => setNombreUsuario(e.target.value)}
              autoComplete="username"
              autoFocus
              disabled={pedirNueva}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlineIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              }}
            />

            {!pedirNueva ? (
              <CampoClave label="Contraseña" value={clave} onChange={setClave} autoComplete="current-password" />
            ) : (
              <>
                <CampoClave
                  label="Contraseña nueva" value={claveNueva} onChange={setClaveNueva}
                  autoComplete="new-password" autoFocus helperText="Mínimo 8 caracteres"
                />
                <CampoClave label="Repite la contraseña nueva" value={repetida} onChange={setRepetida} autoComplete="new-password" />
              </>
            )}

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={cargando}
              sx={{ mt: 1, minHeight: 48 }}
            >
              {cargando ? <CircularProgress size={22} color="inherit" /> : pedirNueva ? 'Guardar e ingresar' : 'Ingresar'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}
