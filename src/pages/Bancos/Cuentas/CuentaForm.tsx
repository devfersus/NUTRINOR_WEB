import { useState, useEffect } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, MenuItem, FormControlLabel, Checkbox,
  CircularProgress, Alert, Box,
} from '@mui/material'
import {
  getTiposCuenta, getMonedas, crearCuenta, actualizarCuenta,
} from '../api/bancosApi'
import type {
  CuentaFinancieraListadoDTO, TipoCuentaDTO, MonedaDTO,
} from '../api/bancosApi'
import { mensajeError } from '../../../shared/api/errores'

interface Props {
  open: boolean
  cuenta: CuentaFinancieraListadoDTO | null  // null = crear
  onClose: () => void
  onGuardado: () => void
}

export default function CuentaForm({ open, cuenta, onClose, onGuardado }: Props) {
  const esEdicion = cuenta !== null

  const [nombre,       setNombre]       = useState('')
  const [idTipoCuenta, setIdTipoCuenta] = useState<number>(0)
  const [idMoneda,     setIdMoneda]     = useState<number>(1)
  const [numeroCuenta, setNumeroCuenta] = useState('')
  const [saldoInicial, setSaldoInicial] = useState<number>(0)
  const [activo,       setActivo]       = useState(true)

  const [tiposCuenta, setTiposCuenta] = useState<TipoCuentaDTO[]>([])
  const [monedas,     setMonedas]     = useState<MonedaDTO[]>([])
  const [cargandoCat, setCargandoCat] = useState(true)
  const [guardando,   setGuardando]   = useState(false)
  const [error,       setError]       = useState<string | null>(null)

  // Cargar catálogos al abrir
  useEffect(() => {
    if (!open) return
    setCargandoCat(true)
    Promise.all([getTiposCuenta(), getMonedas()])
      .then(([tipos, mons]) => {
        setTiposCuenta(tipos)
        setMonedas(mons.filter(m => m.activo))
        if (tipos.length > 0 && !esEdicion) setIdTipoCuenta(tipos[0].id)
      })
      .catch(() => setError('No se pudieron cargar los catálogos.'))
      .finally(() => setCargandoCat(false))
  }, [open, esEdicion])

  // Pre-cargar datos al editar
  useEffect(() => {
    if (cuenta) {
      setNombre(cuenta.nombre)
      setIdTipoCuenta(cuenta.idTipoCuenta)
      setIdMoneda(cuenta.idMoneda)
      setNumeroCuenta(cuenta.numeroCuenta ?? '')
      setSaldoInicial(0)
      setActivo(cuenta.activo)
    } else {
      setNombre('')
      setNumeroCuenta('')
      setSaldoInicial(0)
      setActivo(true)
      setError(null)
    }
  }, [cuenta, open])

  const handleGuardar = async () => {
    if (!nombre.trim()) { setError('El nombre es obligatorio.'); return }
    if (!idTipoCuenta)  { setError('Selecciona el tipo de cuenta.'); return }

    setGuardando(true)
    setError(null)
    try {
      if (esEdicion) {
        await actualizarCuenta(cuenta!.id, {
          nombre: nombre.trim(),
          idTipoCuenta,
          idMoneda,
          numeroCuenta: numeroCuenta.trim() || null,
          activo,
        })
      } else {
        await crearCuenta({
          nombre: nombre.trim(),
          idTipoCuenta,
          idMoneda,
          numeroCuenta: numeroCuenta.trim() || null,
          saldoInicial,
        })
      }
      onGuardado()
      onClose()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar la cuenta. Verifica los datos.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{esEdicion ? 'Editar cuenta financiera' : 'Nueva cuenta financiera'}</DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

        {cargandoCat ? (
          <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
        ) : (
          <Box display="flex" flexDirection="column" gap={2} pt={1}>
            <TextField
              label="Nombre"
              value={nombre}
              onChange={e => setNombre(e.target.value)}
              required
              fullWidth
              inputProps={{ maxLength: 80 }}
            />

            <TextField
              select
              label="Tipo de cuenta"
              value={idTipoCuenta}
              onChange={e => setIdTipoCuenta(Number(e.target.value))}
              required
              fullWidth
            >
              {tiposCuenta.map(t => (
                <MenuItem key={t.id} value={t.id}>{t.nombre}</MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Moneda"
              value={idMoneda}
              onChange={e => setIdMoneda(Number(e.target.value))}
              required
              fullWidth
            >
              {monedas.map(m => (
                <MenuItem key={m.id} value={m.id}>{m.simbolo} {m.nombre}</MenuItem>
              ))}
            </TextField>

            <TextField
              label="N° Cuenta (opcional)"
              value={numeroCuenta}
              onChange={e => setNumeroCuenta(e.target.value)}
              fullWidth
              inputProps={{ maxLength: 30 }}
            />

            {!esEdicion && (
              <TextField
                label="Saldo inicial"
                type="number"
                value={saldoInicial}
                onChange={e => setSaldoInicial(Number(e.target.value))}
                fullWidth
                inputProps={{ min: 0, step: '0.01' }}
              />
            )}

            {esEdicion && (
              <FormControlLabel
                control={<Checkbox checked={activo} onChange={e => setActivo(e.target.checked)} />}
                label="Cuenta activa"
              />
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={guardando}>Cancelar</Button>
        <Button
          variant="contained"
          onClick={handleGuardar}
          disabled={guardando || cargandoCat}
        >
          {guardando ? <CircularProgress size={20} /> : (esEdicion ? 'Guardar cambios' : 'Crear cuenta')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
