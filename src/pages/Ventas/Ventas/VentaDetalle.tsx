import { useState, useEffect } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Box,
  Typography, Chip, Grid, Divider, Tab, Tabs, Table, TableHead,
  TableRow, TableCell, TableBody, CircularProgress, Alert, Tooltip,
} from '@mui/material'
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import { getVentaDetalle, getTicketPreview, getTicketEscpos, emitirVenta, cobrarVenta } from '../api/ventasApi'
import DialogoPago from '../../../shared/components/DialogoPago'
import { mensajeError } from '../../../shared/api/errores'
import type { VentaDetalleDTO } from '../interface/IVenta'
import { getProductosActivos } from '../../Inventario/api/inventarioApi'
import { parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'

interface Props {
  id: number | null
  open: boolean
  onClose: () => void
  /** Se llama cuando la venta cambia (emitida o cobrada) para refrescar el listado */
  onCambio?: () => void
}

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  GUARDADA: 'info',
  PENDIENTE: 'warning',
  PAGADO: 'success',
  ELIMINADA: 'error',
}

function fmt(v: number) { return `S/ ${v.toFixed(2)}` }
function fmtFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function VentaDetalle({ id, open, onClose, onCambio }: Props) {
  const nombreAlmacen = useNombres('almacenes')
  const nombreProducto = useNombres('productos')
  const [recargar, setRecargar] = useState(0)
  const [emitiendo, setEmitiendo] = useState(false)
  const [pagoOpen, setPagoOpen] = useState(false)

  async function handleEmitir() {
    if (!detalle) return
    setEmitiendo(true)
    setError(null)
    try {
      await emitirVenta(detalle.id)
      setRecargar((r) => r + 1)
      onCambio?.()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo emitir la venta.'))
    } finally {
      setEmitiendo(false)
    }
  }

  const [detalle, setDetalle] = useState<VentaDetalleDTO | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState(0)
  const [productoMap, setProductoMap] = useState<Map<number, string>>(new Map())

  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewTexto, setPreviewTexto] = useState('')
  const [cargandoPreview, setCargandoPreview] = useState(false)
  const [cargandoImprimir, setCargandoImprimir] = useState(false)

  useEffect(() => {
    if (!open || !id) { setDetalle(null); return }
    setCargando(true)
    setError(null)
    setTab(0)
    getVentaDetalle(id)
      .then((det) => {
        setDetalle(det)
        // Cargar nombres de productos en paralelo (no bloquea si falla)
        getProductosActivos()
          .then((prods) => setProductoMap(new Map(prods.map((p) => [p.id, p.descripcion]))))
          .catch(() => { /* silencioso: se mostrará "Producto #id" */ })
      })
      .catch((err: unknown) => {
        const detail =
          (err as { response?: { data?: { detail?: string; title?: string } } })
            ?.response?.data?.detail ??
          (err as { response?: { data?: { title?: string } } })
            ?.response?.data?.title ??
          (err as { message?: string })?.message ??
          'No se pudo cargar el detalle de la venta.'
        setError(detail)
      })
      .finally(() => setCargando(false))
  }, [open, id, recargar])

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography fontWeight={600}>
            {detalle ? detalle.numeroComprobante : 'Detalle de venta'}
          </Typography>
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

      <DialogContent dividers>
        {cargando && (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress />
          </Box>
        )}
        {error && <Alert severity="error">{error}</Alert>}
        {detalle && !cargando && (
          <>
            {/* Info cabecera */}
            <Grid container spacing={2} mb={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Cliente</Typography>
                <Typography variant="body2" fontWeight={500}>{detalle.nombreCliente ?? '—'}</Typography>
                {detalle.documentoCliente && (
                  <Typography variant="caption" color="text.secondary">{detalle.documentoCliente}</Typography>
                )}
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Fecha emisión</Typography>
                <Typography variant="body2">{fmtFecha(detalle.fechaEmision)}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Almacén</Typography>
                <Typography variant="body2">{nombreAlmacen(detalle.idAlmacen)}</Typography>
              </Grid>
              {detalle.observacion && (
                <Grid item xs={12}>
                  <Typography variant="caption" color="text.secondary">Observación</Typography>
                  <Typography variant="body2">{detalle.observacion}</Typography>
                </Grid>
              )}
            </Grid>

            <Divider sx={{ mb: 2 }} />

            {/* Tabs */}
            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
              <Tab label={`Productos (${detalle.detalles.length})`} />
              {detalle.esCredito && <Tab label={`Cuotas (${detalle.cuotas.length})`} />}
            </Tabs>

            {tab === 0 && (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>#</TableCell>
                    <TableCell>Producto</TableCell>
                    <TableCell align="right">Cantidad</TableCell>
                    <TableCell align="right">P. Unit.</TableCell>
                    <TableCell align="right">Descuento</TableCell>
                    <TableCell align="right">Importe</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.detalles.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{d.numeroItem}</TableCell>
                      <TableCell>{productoMap.get(d.idProducto) ?? nombreProducto(d.idProducto)}</TableCell>
                      <TableCell align="right">{d.cantidad}</TableCell>
                      <TableCell align="right">{fmt(d.precioUnitario)}</TableCell>
                      <TableCell align="right">{d.descuento > 0 ? fmt(d.descuento) : '—'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 500 }}>{fmt(d.importe)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {tab === 1 && detalle.esCredito && (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>N° Cuota</TableCell>
                    <TableCell>Fecha límite</TableCell>
                    <TableCell align="right">Monto</TableCell>
                    <TableCell>Estado</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.cuotas.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>{c.numero}</TableCell>
                      <TableCell>{fmtFecha(c.fechaLimite)}</TableCell>
                      <TableCell align="right">{fmt(c.monto)}</TableCell>
                      <TableCell>
                        <Chip label={c.pagado ? 'Pagado' : 'Pendiente'} size="small"
                          color={c.pagado ? 'success' : 'warning'} variant="outlined" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {/* Totales */}
            <Box display="flex" justifyContent="flex-end" mt={2}>
              <Box minWidth={240}>
                <Divider sx={{ mb: 1 }} />
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" color="text.secondary">Subtotal</Typography>
                  <Typography variant="body2">{fmt(detalle.subtotal)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" color="text.secondary">IGV</Typography>
                  <Typography variant="body2">{fmt(detalle.igv)}</Typography>
                </Box>
                {detalle.descuentoTotal > 0 && (
                  <Box display="flex" justifyContent="space-between" mb={0.5}>
                    <Typography variant="body2" color="text.secondary">Descuento</Typography>
                    <Typography variant="body2" color="error.main">-{fmt(detalle.descuentoTotal)}</Typography>
                  </Box>
                )}
                <Divider sx={{ my: 1 }} />
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="subtitle2" fontWeight={700}>Total</Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="primary.main">{fmt(detalle.total)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Pagado</Typography>
                  <Typography variant="body2" color="success.main">{fmt(detalle.montoPagado)}</Typography>
                </Box>
                {detalle.saldoPendiente > 0 && (
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">Saldo pendiente</Typography>
                    <Typography variant="body2" color="error.main">{fmt(detalle.saldoPendiente)}</Typography>
                  </Box>
                )}
              </Box>
            </Box>
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        {detalle?.estado === 'GUARDADA' && (
          <Tooltip title="Descuenta el stock y genera el comprobante">
            <span>
              <Button variant="contained" color="primary" onClick={handleEmitir} disabled={emitiendo}
                startIcon={emitiendo ? <CircularProgress size={16} /> : undefined}>
                Emitir
              </Button>
            </span>
          </Tooltip>
        )}
        {detalle && (detalle.estado === 'PENDIENTE' || detalle.estado === 'PAGADO') && detalle.saldoPendiente > 0 && (
          <Button variant="contained" color="success" onClick={() => setPagoOpen(true)}>
            Registrar cobro
          </Button>
        )}
        {detalle && (
          <>
            <Tooltip title="Ver vista previa del ticket">
              <span>
                <Button
                  variant="outlined"
                  startIcon={cargandoPreview ? <CircularProgress size={16} /> : <ReceiptOutlinedIcon />}
                  disabled={cargandoPreview || cargandoImprimir}
                  onClick={async () => {
                    setCargandoPreview(true)
                    try {
                      const res = await getTicketPreview(detalle.id)
                      setPreviewTexto(res.preview)
                      setPreviewOpen(true)
                    } catch (e) {
                      setError(mensajeError(e, 'No se pudo generar la vista previa.'))
                    } finally {
                      setCargandoPreview(false)
                    }
                  }}
                >
                  Vista previa
                </Button>
              </span>
            </Tooltip>
            <Tooltip title="Descargar bytes ESC/POS para impresora térmica">
              <span>
                <Button
                  variant="outlined"
                  color="secondary"
                  startIcon={cargandoImprimir ? <CircularProgress size={16} /> : <PrintOutlinedIcon />}
                  disabled={cargandoPreview || cargandoImprimir}
                  onClick={async () => {
                    setCargandoImprimir(true)
                    try {
                      const bytes = await getTicketEscpos(detalle.id)
                      const blob = new Blob([bytes], { type: 'application/octet-stream' })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `ticket-${detalle.id}.bin`
                      a.click()
                      URL.revokeObjectURL(url)
                    } catch (e) {
                      setError(mensajeError(e, 'No se pudo generar el ticket.'))
                    } finally {
                      setCargandoImprimir(false)
                    }
                  }}
                >
                  Imprimir ESC/POS
                </Button>
              </span>
            </Tooltip>
          </>
        )}
        <Button onClick={onClose} variant="outlined">Cerrar</Button>
      </DialogActions>

      {detalle && (
        <DialogoPago
          open={pagoOpen}
          titulo={`Cobro de ${detalle.numeroComprobante}`}
          saldo={detalle.saldoPendiente}
          textoBoton="Cobrar"
          onClose={() => setPagoOpen(false)}
          onConfirmar={async (datos) => {
            await cobrarVenta(detalle.id, datos)
            setRecargar((r) => r + 1)
            onCambio?.()
          }}
        />
      )}

      {/* ─── MODAL VISTA PREVIA TICKET ──────────────────────────── */}
      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Vista previa del ticket</DialogTitle>
        <DialogContent dividers>
          <Box
            component="pre"
            sx={{
              fontFamily: 'monospace',
              fontSize: 12,
              whiteSpace: 'pre-wrap',
              bgcolor: 'grey.100',
              p: 2,
              borderRadius: 1,
              overflowX: 'auto',
            }}
          >
            {previewTexto}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setPreviewOpen(false)} variant="outlined">Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  )
}
