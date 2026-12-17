import { useState, useEffect } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Box, Button, Typography, Chip, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Skeleton, Alert,
} from '@mui/material'
import { getOrdenDetalle } from '../api/comprasApi'
import type { OrdenCompraDetalleDTO } from '../api/comprasApi'
import { parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'

interface Props {
  id: number | null
  open: boolean
  onClose: () => void
}

function formatMoney(v: number) { return `S/ ${v.toFixed(2)}` }
function formatFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  PENDIENTE: 'warning',
  APROBADA: 'info',
  RECIBIDA: 'success',
  ANULADA: 'error',
}

export default function OrdenCompraDetalle({ id, open, onClose }: Props) {
  const nombreAlmacen = useNombres('almacenes')
  const nombreProducto = useNombres('productos')
  const nombreProveedor = useNombres('proveedores')
  const [detalle, setDetalle] = useState<OrdenCompraDetalleDTO | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    setCargando(true)
    setError(null)
    getOrdenDetalle(id)
      .then(setDetalle)
      .catch(() => setError('No se pudo cargar el detalle.'))
      .finally(() => setCargando(false))
  }, [id])

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6" fontWeight={700}>Detalle de Orden de Compra</Typography>
          {detalle && (
            <Chip
              label={detalle.estado}
              size="small"
              color={estadoColor[detalle.estado] ?? 'default'}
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
                <Typography variant="caption" color="text.secondary">N° Comprobante</Typography>
                <Typography fontFamily="monospace" fontWeight={600}>
                  {detalle.numeroComprobante ?? `${detalle.serie}-${String(detalle.correlativo).padStart(8, '0')}`}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Proveedor</Typography>
                <Typography>{nombreProveedor(detalle.idProveedor)}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Fecha Orden</Typography>
                <Typography>{formatFecha(detalle.fechaOrden)}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Almacén</Typography>
                <Typography>{nombreAlmacen(detalle.idAlmacen)}</Typography>
              </Box>
              {detalle.observacion && (
                <Box gridColumn="1 / -1">
                  <Typography variant="caption" color="text.secondary">Observación</Typography>
                  <Typography>{detalle.observacion}</Typography>
                </Box>
              )}
            </Box>

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle2" fontWeight={700} mb={1}>Productos</Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>#</TableCell>
                    <TableCell>Producto (ID)</TableCell>
                    <TableCell align="right">Cantidad</TableCell>
                    <TableCell align="right">Precio Unit.</TableCell>
                    <TableCell>Tipo IGV</TableCell>
                    <TableCell align="right">Importe</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.detalles.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{d.numeroItem}</TableCell>
                      <TableCell>{nombreProducto(d.idProducto)}</TableCell>
                      <TableCell align="right">{d.cantidad}</TableCell>
                      <TableCell align="right">{formatMoney(d.precioUnitario)}</TableCell>
                      <TableCell>{d.tipoIgv}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{formatMoney(d.importe)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Box mt={2} display="flex" justifyContent="flex-end">
              <Box textAlign="right" minWidth={220}>
                <Box display="flex" justifyContent="space-between" gap={4} mb={0.5}>
                  <Typography variant="body2" color="text.secondary">Subtotal</Typography>
                  <Typography variant="body2">{formatMoney(detalle.subtotal)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" gap={4} mb={0.5}>
                  <Typography variant="body2" color="text.secondary">IGV</Typography>
                  <Typography variant="body2">{formatMoney(detalle.igv)}</Typography>
                </Box>
                <Divider sx={{ my: 1 }} />
                <Box display="flex" justifyContent="space-between" gap={4}>
                  <Typography fontWeight={700}>Total</Typography>
                  <Typography fontWeight={700} color="primary.main">{formatMoney(detalle.total)}</Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  )
}
