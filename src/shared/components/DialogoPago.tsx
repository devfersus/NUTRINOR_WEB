import { useEffect, useState } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  MenuItem, Alert, CircularProgress, Stack, Typography,
} from '@mui/material'
import {
  getMetodosPago, getCuentasActivas,
  type MetodoPagoDTO, type CuentaFinancieraListadoDTO,
} from '../../pages/Bancos/api/bancosApi'
import { mensajeError } from '../api/errores'

export interface DatosPago {
  monto: number
  idMetodoPago: number
  /** null = efectivo en la caja abierta del usuario */
  idCuenta: number | null
  glosa: string | null
}

interface Props {
  open: boolean
  titulo: string
  /** Monto sugerido y máximo permitido (saldo pendiente) */
  saldo: number
  textoBoton?: string
  onClose: () => void
  onConfirmar: (datos: DatosPago) => Promise<void>
}

/** Diálogo común para cobrar una venta, pagar una compra o una letra. */
export default function DialogoPago({ open, titulo, saldo, textoBoton = 'Registrar', onClose, onConfirmar }: Props) {
  const [metodos, setMetodos] = useState<MetodoPagoDTO[]>([])
  const [cuentas, setCuentas] = useState<CuentaFinancieraListadoDTO[]>([])
  const [monto, setMonto] = useState(saldo)
  const [idMetodo, setIdMetodo] = useState(1)
  const [idCuenta, setIdCuenta] = useState<number | ''>('')
  const [glosa, setGlosa] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setMonto(Number(saldo.toFixed(2)))
    setIdMetodo(1)
    setIdCuenta('')
    setGlosa('')
    setError(null)
    Promise.all([getMetodosPago(), getCuentasActivas()])
      .then(([m, c]) => { setMetodos(m.filter((x) => x.activo)); setCuentas(c) })
      .catch((e) => setError(mensajeError(e, 'No se pudieron cargar los métodos de pago.')))
  }, [open, saldo])

  async function confirmar() {
    if (!(monto > 0)) { setError('Ingrese un monto mayor a cero.'); return }
    if (monto > saldo + 0.009) { setError(`El monto no puede superar el saldo (S/ ${saldo.toFixed(2)}).`); return }
    setGuardando(true)
    setError(null)
    try {
      await onConfirmar({ monto, idMetodoPago: idMetodo, idCuenta: idCuenta === '' ? null : idCuenta, glosa: glosa.trim() || null })
      onClose()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo registrar el pago.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Dialog open={open} onClose={guardando ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{titulo}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">Saldo pendiente: S/ {saldo.toFixed(2)}</Typography>
          <TextField label="Monto" type="number" size="small" value={monto}
            onChange={(e) => setMonto(Number(e.target.value))} inputProps={{ min: 0, step: '0.01' }} />
          <TextField select label="Método de pago" size="small" value={idMetodo}
            onChange={(e) => setIdMetodo(Number(e.target.value))}>
            {metodos.map((m) => <MenuItem key={m.id} value={m.id}>{m.nombre}</MenuItem>)}
          </TextField>
          <TextField select label="Cuenta" size="small" value={idCuenta}
            onChange={(e) => setIdCuenta(e.target.value === '' ? '' : Number(e.target.value))}
            helperText="Sin cuenta = efectivo en tu caja abierta">
            <MenuItem value="">Caja (efectivo)</MenuItem>
            {cuentas.map((c) => <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>)}
          </TextField>
          <TextField label="Glosa (opcional)" size="small" value={glosa} onChange={(e) => setGlosa(e.target.value)} />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={guardando}>Cancelar</Button>
        <Button variant="contained" onClick={confirmar} disabled={guardando}
          startIcon={guardando ? <CircularProgress size={16} /> : undefined}>
          {textoBoton}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
