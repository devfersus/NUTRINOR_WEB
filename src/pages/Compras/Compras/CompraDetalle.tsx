import { useState, useEffect } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Box,
  Typography, Chip, Grid, Divider, Tab, Tabs, Table, TableHead,
  TableRow, TableCell, TableBody, CircularProgress, Alert, TextField, MenuItem, Stack,
} from '@mui/material'
import { getCompraDetalle, registrarCompra, pagarCompra } from '../api/comprasApi'
import DialogoPago from '../../../shared/components/DialogoPago'
import { mensajeError } from '../../../shared/api/errores'
import { useNombres } from '../../../shared/hooks/useNombres'
import {
  getMetodosPago, getCuentasActivas, type MetodoPagoDTO, type CuentaFinancieraListadoDTO,
} from '../../Bancos/api/bancosApi'
import type { CompraDetalleDTO } from '../interface/ICompra'
import { parseFecha } from '../../../shared/utils/fechas'

interface Props {
  id: number | null
  open: boolean
  onClose: () => void
  /** Se llama cuando la compra cambia (registrada o pagada) */
  onCambio?: () => void
}

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  PAGADO: 'success',
  PENDIENTE: 'warning',
  BORRADOR: 'info',
  ELIMINADO: 'error',
  'POR VERIFICAR': 'info',
  ANULADO: 'error',
}

function fmt(v: number) { return `S/ ${v.toFixed(2)}` }
function fmtFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function CompraDetalle({ id, open, onClose, onCambio }: Props) {
  const [recargar, setRecargar] = useState(0)
  const [pagoOpen, setPagoOpen] = useState(false)
  const [registrarOpen, setRegistrarOpen] = useState(false)
  const [registrando, setRegistrando] = useState(false)
  const [metodos, setMetodos] = useState<MetodoPagoDTO[]>([])
  const [cuentas, setCuentas] = useState<CuentaFinancieraListadoDTO[]>([])
  const [idMetodo, setIdMetodo] = useState(1)
  const [idCuenta, setIdCuenta] = useState<number | ''>('')
  const nombreProveedor = useNombres('proveedores')
  const nombreProducto = useNombres('productos')
  const nombreAlmacen = useNombres('almacenes')

  useEffect(() => {
    if (!registrarOpen) return
    Promise.all([getMetodosPago(), getCuentasActivas()])
      .then(([m, c]) => { setMetodos(m.filter((x) => x.activo)); setCuentas(c) })
      .catch((e) => setError(mensajeError(e, 'No se pudieron cargar los métodos de pago.')))
  }, [registrarOpen])

  async function handleRegistrar() {
    if (!detalle) return
    setRegistrando(true)
    setError(null)
    try {
      const contado = detalle.tipoCompra === 'CONTADO'
      await registrarCompra(detalle.id, {
        idMetodoPago: contado ? idMetodo : null,
        idCuenta: contado && idCuenta !== '' ? idCuenta : null,
      })
      setRegistrarOpen(false)
      setRecargar((r) => r + 1)
      onCambio?.()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo registrar la compra.'))
      setRegistrarOpen(false)
    } finally {
      setRegistrando(false)
    }
  }

  const [detalle, setDetalle] = useState<CompraDetalleDTO | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState(0)

  useEffect(() => {
    if (!open || !id) { setDetalle(null); return }
    setCargando(true)
    setError(null)
    setTab(0)
    void getCompraDetalle(id)
      .then(setDetalle)
      .catch((e) => setError(mensajeError(e, 'No se pudo cargar el detalle de la compra.')))
      .finally(() => setCargando(false))
  }, [open, id, recargar])

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography fontWeight={600}>
            {detalle ? (detalle.numeroDocumento ?? `Compra #${detalle.id}`) : 'Detalle de compra'}
          </Typography>
          {detalle && (
            <Box display="flex" gap={1} alignItems="center">
              {detalle.verificado && (
                <Chip label="Verificada" size="small" color="success" variant="filled" />
              )}
              <Chip
                label={detalle.estado}
                size="small"
                color={estadoColor[detalle.estado] ?? 'default'}
                variant="outlined"
              />
            </Box>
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
                <Typography variant="caption" color="text.secondary">Proveedor</Typography>
                <Typography variant="body2" fontWeight={500}>{nombreProveedor(detalle.idProveedor)}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Tipo compra</Typography>
                <Typography variant="body2">{detalle.tipoCompra}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Fecha compra</Typography>
                <Typography variant="body2">{fmtFecha(detalle.fechaCompra)}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">Almacén</Typography>
                <Typography variant="body2">{nombreAlmacen(detalle.idAlmacen)}</Typography>
              </Grid>
              {detalle.fechaVencimiento && (
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Vencimiento</Typography>
                  <Typography variant="body2" color={parseFecha(detalle.fechaVencimiento) < new Date() ? 'error.main' : 'text.primary'}>
                    {fmtFecha(detalle.fechaVencimiento)}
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

            {/* Tabs */}
            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
              <Tab label={`Productos (${detalle.detalles.length})`} />
              {detalle.gastos.length > 0 && <Tab label={`Gastos (${detalle.gastos.length})`} />}
              {detalle.pagos.length > 0 && <Tab label={`Pagos (${detalle.pagos.length})`} />}
            </Tabs>

            {tab === 0 && (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>#</TableCell>
                    <TableCell>Producto</TableCell>
                    <TableCell align="right">Cantidad</TableCell>
                    <TableCell align="right">P. Unit.</TableCell>
                    <TableCell>Tipo IGV</TableCell>
                    <TableCell align="right">Val. Compra</TableCell>
                    <TableCell align="right">Impuesto</TableCell>
                    <TableCell align="right">Importe</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.detalles.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{d.numeroItem}</TableCell>
                      <TableCell>{nombreProducto(d.idProducto)}</TableCell>
                      <TableCell align="right">{d.cantidad}</TableCell>
                      <TableCell align="right">{fmt(d.precioUnitario)}</TableCell>
                      <TableCell>
                        <Chip
                          label={d.tipoIgv}
                          size="small"
                          variant="outlined"
                          color={d.tipoIgv === 'SIN_IGV' ? 'default' : 'info'}
                        />
                      </TableCell>
                      <TableCell align="right">{fmt(d.valorCompra)}</TableCell>
                      <TableCell align="right">{d.impuesto > 0 ? fmt(d.impuesto) : '—'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 500 }}>{fmt(d.importe)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {tab === 1 && detalle.gastos.length > 0 && (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Concepto</TableCell>
                    <TableCell align="right">Monto</TableCell>
                    <TableCell>Nota</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.gastos.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell>Concepto #{g.idConcepto}</TableCell>
                      <TableCell align="right">{fmt(g.monto)}</TableCell>
                      <TableCell>{g.nota ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {tab === (detalle.gastos.length > 0 ? 2 : 1) && detalle.pagos.length > 0 && (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Movimiento</TableCell>
                    <TableCell align="right">Monto</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detalle.pagos.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>#{p.idMovimientoFinanciero}</TableCell>
                      <TableCell align="right">{fmt(p.monto)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {/* Totales */}
            <Box display="flex" justifyContent="flex-end" mt={2}>
              <Box minWidth={260}>
                <Divider sx={{ mb: 1 }} />
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" color="text.secondary">Subtotal</Typography>
                  <Typography variant="body2">{fmt(detalle.subtotal)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" color="text.secondary">IGV</Typography>
                  <Typography variant="body2">{fmt(detalle.igv)}</Typography>
                </Box>
                {detalle.totalGastos > 0 && (
                  <Box display="flex" justifyContent="space-between" mb={0.5}>
                    <Typography variant="body2" color="text.secondary">Gastos adicionales</Typography>
                    <Typography variant="body2">{fmt(detalle.totalGastos)}</Typography>
                  </Box>
                )}
                <Divider sx={{ my: 1 }} />
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="subtitle2" fontWeight={700}>Total</Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="primary.main">{fmt(detalle.total)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={0.5}>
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
        {detalle?.estado === 'BORRADOR' && (
          <Button variant="contained" onClick={() => setRegistrarOpen(true)}>
            Registrar compra
          </Button>
        )}
        {detalle && (detalle.estado === 'PENDIENTE' || detalle.estado === 'PAGADO') && detalle.saldoPendiente > 0 && (
          <Button variant="contained" color="success" onClick={() => setPagoOpen(true)}>
            Registrar pago
          </Button>
        )}
        <Button onClick={onClose} variant="outlined">Cerrar</Button>
      </DialogActions>

      {detalle && (
        <DialogoPago
          open={pagoOpen}
          titulo={`Pago de la compra ${detalle.numeroDocumento ?? '#' + detalle.id}`}
          saldo={detalle.saldoPendiente}
          textoBoton="Pagar"
          onClose={() => setPagoOpen(false)}
          onConfirmar={async (datos) => {
            await pagarCompra(detalle.id, datos)
            setRecargar((r) => r + 1)
            onCambio?.()
          }}
        />
      )}

      <Dialog open={registrarOpen} onClose={() => setRegistrarOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Registrar compra</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2">
              Se ingresará la mercadería al almacén y se actualizarán los precios.
              {detalle?.tipoCompra === 'CONTADO' ? ' Como es al contado, se registrará el pago del total.' : ' Queda pendiente de pago (crédito).'}
            </Typography>
            {detalle?.tipoCompra === 'CONTADO' && (
              <>
                <TextField select size="small" label="Método de pago" value={idMetodo}
                  onChange={(e) => setIdMetodo(Number(e.target.value))}>
                  {metodos.map((m) => <MenuItem key={m.id} value={m.id}>{m.nombre}</MenuItem>)}
                </TextField>
                <TextField select size="small" label="Cuenta" value={idCuenta}
                  helperText="Sin cuenta = efectivo de tu caja abierta"
                  onChange={(e) => setIdCuenta(e.target.value === '' ? '' : Number(e.target.value))}>
                  <MenuItem value="">Caja (efectivo)</MenuItem>
                  {cuentas.map((c) => <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>)}
                </TextField>
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setRegistrarOpen(false)} disabled={registrando}>Cancelar</Button>
          <Button variant="contained" onClick={handleRegistrar} disabled={registrando}
            startIcon={registrando ? <CircularProgress size={16} /> : undefined}>
            Registrar
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  )
}
