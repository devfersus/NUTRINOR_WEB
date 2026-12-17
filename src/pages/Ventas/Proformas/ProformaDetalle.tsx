import { useState, useEffect } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Box,
  Typography, Chip, Grid, Divider, Table, TableHead,
  TableRow, TableCell, TableBody, CircularProgress, Alert, Paper, TextField, MenuItem,
} from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { getProformaDetalle, getSeriesVenta, convertirProformaEnVenta, emitirVenta } from '../api/ventasApi'
import type { SerieDTO } from '../interface/IVenta'
import { mensajeError } from '../../../shared/api/errores'
import type { ProformaDetalleDTO } from '../interface/IVenta'
import { getProductosActivos } from '../../Inventario/api/inventarioApi'
import type { ProductoListadoDTO } from '../../Inventario/interface/IInventario'
import { parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'

interface Props {
  id: number | null
  open: boolean
  onClose: () => void
}

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  PENDIENTE: 'warning',
  CONCRETADO: 'success',
  ELIMINADA: 'error',
}

function fmt(v: number) { return `S/ ${v.toFixed(2)}` }
function fmtFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function ProformaDetalle({ id, open, onClose }: Props) {
  const nombreCliente = useNombres('clientes')
  const nombreProducto = useNombres('productos')
  const [detalle, setDetalle] = useState<ProformaDetalleDTO | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [productoMap, setProductoMap] = useState<Map<number, string>>(new Map())
  const [series, setSeries] = useState<SerieDTO[]>([])
  const [idSerie, setIdSerie] = useState<number | ''>('')
  const [convirtiendo, setConvirtiendo] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    getSeriesVenta()
      .then((s) => {
        const validas = s.filter((x) => x.activo && [1, 2, 3].includes(x.idTipoComprobante))
        setSeries(validas)
        if (validas.length) setIdSerie(validas[0].id)
      })
      .catch(() => { /* el botón queda deshabilitado sin series */ })
  }, [open])

  async function handleConvertir() {
    if (!detalle || idSerie === '') return
    setConvirtiendo(true)
    setError(null)
    try {
      const idVenta = await convertirProformaEnVenta(detalle.id, idSerie)
      try {
        await emitirVenta(idVenta)
      } catch (e) {
        setError(`Se creó la venta pero no se pudo emitir: ${mensajeError(e, 'error desconocido')} Emítela desde el listado de ventas.`)
        return
      }
      onClose()
      navigate('/ventas')
    } catch (e) {
      setError(mensajeError(e, 'No se pudo convertir la proforma en venta.'))
    } finally {
      setConvirtiendo(false)
    }
  }

  useEffect(() => {
    if (!open || !id) { setDetalle(null); return }
    setCargando(true)
    setError(null)
    Promise.all([
      getProformaDetalle(id),
      getProductosActivos(),
    ])
      .then(([det, prods]: [ProformaDetalleDTO, ProductoListadoDTO[]]) => {
        setDetalle(det)
        setProductoMap(new Map(prods.map((p) => [p.id, p.descripcion])))
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo cargar el detalle de la proforma.')))
      .finally(() => setCargando(false))
  }, [open, id])

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography fontWeight={600}>
            {detalle ? detalle.numeroProforma : 'Detalle de proforma'}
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
            <Grid container spacing={2} mb={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Cliente</Typography>
                <Typography variant="body2" fontWeight={500}>{nombreCliente(detalle.idCliente)}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Fecha emisión</Typography>
                <Typography variant="body2">{fmtFecha(detalle.fechaEmision)}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Vence</Typography>
                <Typography variant="body2">
                  {detalle.fechaExpiracion ? fmtFecha(detalle.fechaExpiracion) : '—'}
                </Typography>
              </Grid>
              {detalle.idVenta && (
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="text.secondary">Venta vinculada</Typography>
                  <Typography variant="body2" color="success.main" fontWeight={500}>
                    Venta #{detalle.idVenta}
                  </Typography>
                </Grid>
              )}
              {detalle.observacion && (
                <Grid item xs={12}>
                  <Typography variant="caption" color="text.secondary">Observación</Typography>
                  <Typography variant="body2">{detalle.observacion}</Typography>
                </Grid>
              )}
            </Grid>

            <Divider sx={{ mb: 2 }} />

            <Typography variant="subtitle2" fontWeight={600} mb={1}>Productos</Typography>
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
                <Divider sx={{ my: 1 }} />
                <Box display="flex" justifyContent="space-between">
                  <Typography variant="subtitle2" fontWeight={700}>Total</Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="primary.main">{fmt(detalle.total)}</Typography>
                </Box>
              </Box>
            </Box>

            {detalle.idVenta == null && detalle.estado === 'PENDIENTE' && (
              <Paper variant="outlined" sx={{ mt: 2, p: 1.5, bgcolor: 'info.50' }}>
                <Typography variant="caption" color="info.main">
                  Esta proforma está pendiente. Para convertirla en venta, cree la venta desde el módulo de Ventas.
                </Typography>
              </Paper>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        {detalle?.estado === 'PENDIENTE' && (
          <>
            <TextField select size="small" label="Comprobante" value={idSerie} sx={{ minWidth: 200 }}
              onChange={(e) => setIdSerie(Number(e.target.value))}>
              {series.map((x) => (
                <MenuItem key={x.id} value={x.id}>{x.nombreTipoComprobante} {x.serie}</MenuItem>
              ))}
            </TextField>
            <Button variant="contained" onClick={handleConvertir} disabled={convirtiendo || idSerie === ''}
              startIcon={convirtiendo ? <CircularProgress size={16} /> : undefined}>
              Convertir en venta
            </Button>
          </>
        )}
        <Button onClick={onClose} variant="outlined">Cerrar</Button>
      </DialogActions>
    </Dialog>
  )
}
