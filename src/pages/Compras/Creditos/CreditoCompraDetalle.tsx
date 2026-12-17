import { useState, useEffect } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Box, Button, Typography, Chip, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Skeleton, Alert,
} from '@mui/material'
import { getCreditoDetalle, pagarLetra } from '../api/comprasApi'
import DialogoPago from '../../../shared/components/DialogoPago'
import { mensajeError } from '../../../shared/api/errores'
import type { CreditoCompraDetalleDTO } from '../api/comprasApi'
import { parseFecha } from '../../../shared/utils/fechas'

interface Props {
  id: number | null
  open: boolean
  onClose: () => void
  /** Se llama cuando se paga una letra */
  onCambio?: () => void
}

function formatMoney(v: number) { return `S/ ${v.toFixed(2)}` }
function formatFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

const estadoChip: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  PENDIENTE: 'warning',
  PAGADO: 'success',
  VENCIDO: 'error',
  ANULADO: 'default',
}

export default function CreditoCompraDetalle({ id, open, onClose, onCambio }: Props) {
  const [recargar, setRecargar] = useState(0)
  const [letraPago, setLetraPago] = useState<{ id: number; numero: number; saldo: number } | null>(null)
  const [detalle, setDetalle] = useState<CreditoCompraDetalleDTO | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    setCargando(true)
    setError(null)
    getCreditoDetalle(id)
      .then(setDetalle)
      .catch((e) => setError(mensajeError(e, 'No se pudo cargar el detalle del crédito.')))
      .finally(() => setCargando(false))
  }, [id, recargar])

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6" fontWeight={700}>Detalle de Crédito de Compra</Typography>
          {detalle && (
            <Chip
              label={detalle.estado}
              size="small"
              color={estadoChip[detalle.estado] ?? 'default'}
              variant="outlined"
            />
          )}
        </Box>
      </DialogTitle>

      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {cargando && (
          <Box>{[...Array(4)].map((_, i) => <Skeleton key={i} height={40} />)}</Box>
        )}

        {detalle && !cargando && (
          <Box>
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} mb={2}>
              <Box>
                <Typography variant="caption" color="text.secondary">Asignado a</Typography>
                <Typography fontWeight={600}>
                  {detalle.asignarA === 'PROVEEDOR'
                    ? `Proveedor #${detalle.idProveedor}`
                    : `Entidad Financiera #${detalle.idEntidadFinanciera}`}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Fecha Emisión</Typography>
                <Typography>{formatFecha(detalle.fechaEmision)}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Modo de Pago</Typography>
                <Typography>{detalle.modoPago}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Tipo Letra</Typography>
                <Typography>{detalle.tipoLetra} — {detalle.numeroLetras} letras</Typography>
              </Box>
            </Box>

            <Box display="flex" gap={2} mb={2} flexWrap="wrap">
              <Paper variant="outlined" sx={{ p: 1.5, minWidth: 130 }}>
                <Typography variant="caption" color="text.secondary">Monto total</Typography>
                <Typography fontWeight={700} color="primary.main">{formatMoney(detalle.monto)}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1.5, minWidth: 130 }}>
                <Typography variant="caption" color="text.secondary">Pagado</Typography>
                <Typography fontWeight={700} color="success.main">{formatMoney(detalle.montoPagado)}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1.5, minWidth: 130 }}>
                <Typography variant="caption" color="text.secondary">Saldo pendiente</Typography>
                <Typography fontWeight={700} color={detalle.monto - detalle.montoPagado > 0 ? 'error.main' : 'text.secondary'}>
                  {formatMoney(detalle.monto - detalle.montoPagado)}
                </Typography>
              </Paper>
            </Box>

            {detalle.letras.length > 0 && (
              <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle2" fontWeight={700} mb={1}>Letras</Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>#</TableCell>
                        <TableCell>Ref. Documento</TableCell>
                        <TableCell>Fecha Emisión</TableCell>
                        <TableCell>Fecha Límite</TableCell>
                        <TableCell align="right">Importe</TableCell>
                        <TableCell align="right">Pagado</TableCell>
                        <TableCell>Estado</TableCell>
                        <TableCell />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {detalle.letras.map((l) => (
                        <TableRow key={l.id}>
                          <TableCell>{l.numeroLetra}</TableCell>
                          <TableCell>{l.documentoReferencia ?? '—'}</TableCell>
                          <TableCell>{formatFecha(l.fechaEmision)}</TableCell>
                          <TableCell>{formatFecha(l.fechaLimite)}</TableCell>
                          <TableCell align="right">{formatMoney(l.importe)}</TableCell>
                          <TableCell align="right">{l.montoPagado > 0 ? formatMoney(l.montoPagado) : '—'}</TableCell>
                          <TableCell>
                            <Chip
                              label={l.estado}
                              size="small"
                              color={estadoChip[l.estado] ?? 'default'}
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell>
                            {l.importe - l.montoPagado > 0.009 && (
                              <Button size="small" variant="outlined" color="success"
                                onClick={() => setLetraPago({ id: l.id, numero: l.numeroLetra, saldo: l.importe - l.montoPagado })}>
                                Pagar
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cerrar</Button>
      </DialogActions>

      <DialogoPago
        open={!!letraPago}
        titulo={`Pago de la letra ${letraPago?.numero ?? ''}`}
        saldo={letraPago?.saldo ?? 0}
        textoBoton="Pagar"
        onClose={() => setLetraPago(null)}
        onConfirmar={async (datos) => {
          if (!letraPago) return
          await pagarLetra({ idLetra: letraPago.id, montoPagado: datos.monto, idMetodoPago: datos.idMetodoPago, idCuenta: datos.idCuenta })
          setRecargar((r) => r + 1)
          onCambio?.()
        }}
      />
    </Dialog>
  )
}
