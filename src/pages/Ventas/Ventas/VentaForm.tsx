import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Paper, Grid, TextField, MenuItem, Typography, Button, Divider,
  Table, TableHead, TableRow, TableCell, TableBody, IconButton,
  Tooltip, Alert, CircularProgress, Autocomplete, Checkbox,
  FormControlLabel,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

import {
  getTiposComprobante, getSeriesVenta, getAfectacionesIgv, crearVenta, emitirVenta,
} from '../api/ventasApi'
import type { TipoComprobanteDTO, SerieDTO, AfectacionIgvDTO, RegistrarDetalleVentaDTO } from '../interface/IVenta'
import { getClientesActivos, getEmpleadosActivos } from '../../Contactos/api/contactosApi'
import type { ClienteListadoDTO, EmpleadoListadoDTO } from '../../Contactos/interface/IContacto'
import { getAlmacenes, getProductosActivos, getUnidadesMedida } from '../../Inventario/api/inventarioApi'
import type { AlmacenDTO, ProductoListadoDTO, UnidadMedidaDTO } from '../../Inventario/interface/IInventario'
import { almacenHabitual } from '../../../shared/utils/almacenHabitual'
import { mensajeError } from '../../../shared/api/errores'
import { fechaISO, hoyISO } from '../../../shared/utils/fechas'

const hoy = hoyISO()

interface LineaItem {
  _key: number
  idProducto: number | null
  productoLabel: string
  idAlmacen: number
  idUnidadMedida: number
  idAfectacionIgv: number
  cantidad: number
  precioUnitario: number
  descuento: number
}

let keySeq = 0
function nuevaLinea(idAlmacen: number): LineaItem {
  return { _key: ++keySeq, idProducto: null, productoLabel: '', idAlmacen, idUnidadMedida: 0, idAfectacionIgv: 1, cantidad: 1, precioUnitario: 0, descuento: 0 }
}

function calcularImporte(l: LineaItem) {
  return Math.max(0, l.cantidad * l.precioUnitario - l.descuento)
}

// IDs de afectación IGV que aplican impuesto (id=1: IGV 18%, id=2-3: gravadas gratuitas)
const AFECTACIONES_CON_IGV = new Set([1, 2, 3])

export default function VentaForm() {
  const navigate = useNavigate()

  // Catálogos
  const [tiposComprobante, setTiposComprobante] = useState<TipoComprobanteDTO[]>([])
  const [series, setSeries] = useState<SerieDTO[]>([])
  const [afectaciones, setAfectaciones] = useState<AfectacionIgvDTO[]>([])
  const [clientes, setClientes] = useState<ClienteListadoDTO[]>([])
  const [empleados, setEmpleados] = useState<EmpleadoListadoDTO[]>([])
  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true)

  // Cabecera
  const [idTipoComprobante, setIdTipoComprobante] = useState<number>(0)
  const [idSerie, setIdSerie] = useState<number>(0)
  const [clienteSeleccionado, setClienteSeleccionado] = useState<ClienteListadoDTO | null>(null)
  const [idAlmacen, setIdAlmacen] = useState<number>(0)
  const [idEmpleado, setIdEmpleado] = useState<number | ''>('')
  const [fechaEmision, setFechaEmision] = useState(hoy)
  const [esCredito, setEsCredito] = useState(false)
  const [diasCredito, setDiasCredito] = useState<number>(30)
  const [igvIncluido, setIgvIncluido] = useState(false)
  const [observacion, setObservacion] = useState('')

  // Líneas
  const [lineas, setLineas] = useState<LineaItem[]>([])

  // Estado del form
  const [guardando, setGuardando] = useState(false)
  const [ventaGuardadaId, setVentaGuardadaId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const [tc, sr, af, cl, em, al, pr, um] = await Promise.all([
          getTiposComprobante(),
          getSeriesVenta(),
          getAfectacionesIgv(),
          getClientesActivos(),
          getEmpleadosActivos(),
          getAlmacenes(),
          getProductosActivos(),
          getUnidadesMedida(),
        ])
        setTiposComprobante(tc.filter((t) => t.activo))
        setSeries(sr.filter((s) => s.activo))
        setAfectaciones(af)
        setClientes(cl)
        setEmpleados(em)
        setAlmacenes(al.filter((a) => a.activo))
        setProductos(pr)
        setUnidades(um)

        // Defaults
        const primerTipo = tc.find((t) => t.activo)
        if (primerTipo) setIdTipoComprobante(primerTipo.id)
        const primerAlmacen = al.find((a) => a.activo)
        if (primerAlmacen) {
          setIdAlmacen(primerAlmacen.id)
          setLineas([nuevaLinea(primerAlmacen.id)])
        }
      } catch (e) {
        setError(mensajeError(e, 'Error al cargar los datos del formulario.'))
      } finally {
        setCargandoCatalogos(false)
      }
    })()
  }, [])

  // Series filtradas por tipo comprobante seleccionado
  const seriesFiltradas = useMemo(
    () => series.filter((s) => s.idTipoComprobante === idTipoComprobante),
    [series, idTipoComprobante],
  )

  useEffect(() => {
    const primera = seriesFiltradas[0]
    setIdSerie(primera?.id ?? 0)
  }, [seriesFiltradas])

  // Las líneas cuyo producto tiene almacén habitual, o que se cambiaron a mano, conservan el suyo
  function cambiarAlmacen(nuevo: number) {
    setLineas((prev) => prev.map((l) => {
      const habitual = almacenHabitual(productos.find((p) => p.id === l.idProducto), almacenes)
      return l.idAlmacen === idAlmacen && !habitual ? { ...l, idAlmacen: nuevo } : l
    }))
    setIdAlmacen(nuevo)
  }

  // Cálculos de totales
  const totales = useMemo(() => {
    let subtotal = 0
    let igv = 0
    let descuentoTotal = 0

    for (const l of lineas) {
      const importe = calcularImporte(l)
      descuentoTotal += l.descuento
      if (igvIncluido) {
        // IGV incluido en precio: valor venta = importe / 1.18
        if (AFECTACIONES_CON_IGV.has(l.idAfectacionIgv)) {
          subtotal += importe / 1.18
          igv += importe - importe / 1.18
        } else {
          subtotal += importe
        }
      } else {
        subtotal += importe
        if (AFECTACIONES_CON_IGV.has(l.idAfectacionIgv)) {
          igv += importe * 0.18
        }
      }
    }
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      igv: Math.round(igv * 100) / 100,
      descuentoTotal: Math.round(descuentoTotal * 100) / 100,
      total: Math.round((subtotal + igv) * 100) / 100,
    }
  }, [lineas, igvIncluido])

  function agregarLinea() {
    setLineas((prev) => [...prev, nuevaLinea(idAlmacen)])
  }

  function eliminarLinea(key: number) {
    setLineas((prev) => prev.filter((l) => l._key !== key))
  }

  function actualizarLinea(key: number, cambios: Partial<LineaItem>) {
    setLineas((prev) => prev.map((l) => l._key === key ? { ...l, ...cambios } : l))
  }

  function seleccionarProducto(key: number, producto: ProductoListadoDTO | null) {
    if (!producto) {
      actualizarLinea(key, { idProducto: null, productoLabel: '', precioUnitario: 0, idUnidadMedida: 0, idAlmacen })
      return
    }
    actualizarLinea(key, {
      idProducto: producto.id,
      productoLabel: producto.descripcion,
      precioUnitario: producto.precioVenta,
      idUnidadMedida: producto.idUnidadMedida,
      idAlmacen: almacenHabitual(producto, almacenes) ?? idAlmacen,
      idAfectacionIgv: 1, // IGV 18% por defecto
    })
  }

  async function handleGuardar() {
    if (!clienteSeleccionado) { setError('Selecciona un cliente.'); return }
    if (!idAlmacen) { setError('Selecciona un almacén.'); return }
    if (!idSerie) { setError('Selecciona una serie.'); return }
    if (lineas.length === 0) { setError('Agrega al menos un producto.'); return }
    const lineasInvalidas = lineas.filter((l) => !l.idProducto || l.cantidad <= 0)
    if (lineasInvalidas.length > 0) { setError('Todas las líneas deben tener producto y cantidad válida.'); return }

    setGuardando(true)
    setError(null)

    const serieObj = series.find((s) => s.id === idSerie)

    try {
      const detalles: RegistrarDetalleVentaDTO[] = lineas.map((l, i) => ({
        numeroItem: i + 1,
        idProducto: l.idProducto!,
        idAlmacen: l.idAlmacen,
        idUnidadMedida: l.idUnidadMedida,
        idAfectacionIgv: l.idAfectacionIgv,
        cantidad: l.cantidad,
        cantidadBase: l.cantidad,
        precioUnitario: l.precioUnitario,
        tipoDescuento: 'M',      // 'M'=monto, 'P'=porcentaje (BD no acepta 'N')
        valorDescuento: l.descuento,
        descuento: l.descuento,  // columna calculada en BD, ignorada en INSERT
      }))

      const fechaVencimiento = esCredito
        ? fechaISO(new Date(Date.now() + diasCredito * 86400000))
        : null

      const idVenta = await crearVenta({
        idTipoComprobante,
        idSerie,
        serie: serieObj?.serie ?? '',
        idCliente: clienteSeleccionado.id,
        idMoneda: 1,
        tipoCambio: 1,
        idAlmacen,
        idEmpleado: idEmpleado || null,
        fechaEmision,
        fechaVencimiento,
        diasCredito: esCredito ? diasCredito : null,
        esCredito,
        observacion: observacion || null,
        nombreCliente: clienteSeleccionado.nombreCompleto,
        documentoCliente: clienteSeleccionado.numeroDocumento,
        origenVenta: 'FORMULARIO',
        igvIncluido,
        tipoImpresion: 'A4',
        subtotal: totales.subtotal,
        igv: totales.igv,
        isc: 0,
        icbper: 0,
        descuentoGlobal: 0,
        descuentoTotal: totales.descuentoTotal,
        total: totales.total,
        detalles,
        cuotas: [],
      })
      setVentaGuardadaId(idVenta)
      // Emitir enseguida: descuenta el stock y genera el comprobante
      try {
        await emitirVenta(idVenta)
      } catch (errEmitir) {
        setError(`La venta se guardó pero no se pudo emitir: ${mensajeError(errEmitir, 'error desconocido')} Corrige el problema y emítela desde el listado de ventas.`)
        return
      }
      navigate('/ventas')
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'No se pudo guardar la venta. Verifica los datos e inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  if (cargandoCatalogos) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={300}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      {/* Encabezado de página */}
      <Box display="flex" alignItems="center" gap={2} mb={3}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/ventas')} variant="outlined" size="small">
          Volver
        </Button>
        <Box>
          <Typography variant="h5" fontWeight={600}>Nueva Venta</Typography>
          <Typography variant="body2" color="text.secondary">Registrar una nueva venta a cliente</Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {/* Cabecera */}
      <Paper sx={{ p: 3, mb: 2 }}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Datos de la venta</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select label="Tipo comprobante *" fullWidth size="small"
              value={idTipoComprobante}
              onChange={(e) => setIdTipoComprobante(Number(e.target.value))}
            >
              {tiposComprobante.map((t) => (
                <MenuItem key={t.id} value={t.id}>{t.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select label="Serie *" fullWidth size="small"
              value={idSerie}
              onChange={(e) => setIdSerie(Number(e.target.value))}
            >
              {seriesFiltradas.length === 0
                ? <MenuItem value={0} disabled>No hay series disponibles</MenuItem>
                : seriesFiltradas.map((s) => (
                  <MenuItem key={s.id} value={s.id}>{s.serie}</MenuItem>
                ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              label="Fecha emisión *" type="date" fullWidth size="small"
              value={fechaEmision}
              onChange={(e) => setFechaEmision(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select label="Almacén *" fullWidth size="small"
              value={idAlmacen}
              onChange={(e) => cambiarAlmacen(Number(e.target.value))}
            >
              {almacenes.map((a) => (
                <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Autocomplete
              options={clientes}
              getOptionLabel={(c) => `${c.nombreCompleto} - ${c.numeroDocumento ?? ''}`}
              value={clienteSeleccionado}
              onChange={(_, val) => setClienteSeleccionado(val)}
              renderInput={(params) => (
                <TextField {...params} label="Cliente *" size="small" />
              )}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <Autocomplete
              options={empleados}
              getOptionLabel={(e) => e.nombreCompleto}
              value={empleados.find((e) => e.id === idEmpleado) ?? null}
              onChange={(_, val) => setIdEmpleado(val?.id ?? '')}
              renderInput={(params) => (
                <TextField {...params} label="Vendedor (opcional)" size="small" />
              )}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              label="Observación" fullWidth size="small"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <FormControlLabel
              control={<Checkbox checked={igvIncluido} onChange={(e) => setIgvIncluido(e.target.checked)} size="small" />}
              label="IGV incluido en precio"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControlLabel
              control={<Checkbox checked={esCredito} onChange={(e) => setEsCredito(e.target.checked)} size="small" />}
              label="Venta a crédito"
            />
          </Grid>
          {esCredito && (
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Días de crédito" type="number" fullWidth size="small"
                value={diasCredito}
                onChange={(e) => setDiasCredito(Number(e.target.value))}
                inputProps={{ min: 1 }}
              />
            </Grid>
          )}
        </Grid>
      </Paper>

      {/* Líneas de productos */}
      <Paper sx={{ p: 3, mb: 2 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="subtitle1" fontWeight={600}>Productos</Typography>
          <Button size="small" startIcon={<AddIcon />} onClick={agregarLinea} variant="outlined">
            Agregar línea
          </Button>
        </Box>

        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 220 }}>Producto</TableCell>
                <TableCell sx={{ minWidth: 160 }}>Almacén</TableCell>
                <TableCell sx={{ minWidth: 130 }}>Unidad medida</TableCell>
                <TableCell sx={{ minWidth: 130 }}>Afectación IGV</TableCell>
                <TableCell sx={{ minWidth: 90 }}>Cantidad</TableCell>
                <TableCell sx={{ minWidth: 110 }}>Precio unit.</TableCell>
                <TableCell sx={{ minWidth: 90 }}>Descuento</TableCell>
                <TableCell align="right" sx={{ minWidth: 100 }}>Importe</TableCell>
                <TableCell sx={{ width: 48 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {lineas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 3 }}>
                    <Typography variant="body2" color="text.secondary">
                      Haz clic en "Agregar línea" para añadir productos
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {lineas.map((linea) => (
                <TableRow key={linea._key}>
                  <TableCell>
                    <Autocomplete
                      size="small"
                      options={productos}
                      getOptionLabel={(p) => p.descripcion}
                      value={productos.find((p) => p.id === linea.idProducto) ?? null}
                      onChange={(_, val) => seleccionarProducto(linea._key, val)}
                      renderInput={(params) => <TextField {...params} placeholder="Buscar producto..." />}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      select size="small" fullWidth
                      value={linea.idAlmacen}
                      onChange={(e) => actualizarLinea(linea._key, { idAlmacen: Number(e.target.value) })}
                      inputProps={{ 'aria-label': 'Almacén del producto' }}
                    >
                      {almacenes.map((a) => (
                        <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell>
                    <TextField
                      select size="small" fullWidth
                      value={linea.idUnidadMedida}
                      onChange={(e) => actualizarLinea(linea._key, { idUnidadMedida: Number(e.target.value) })}
                    >
                      {unidades.map((u) => (
                        <MenuItem key={u.id} value={u.id}>{u.abreviatura}</MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell>
                    <TextField
                      select size="small" fullWidth
                      value={linea.idAfectacionIgv}
                      onChange={(e) => actualizarLinea(linea._key, { idAfectacionIgv: Number(e.target.value) })}
                    >
                      {afectaciones.map((a) => (
                        <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small" type="number" fullWidth
                      value={linea.cantidad}
                      onChange={(e) => actualizarLinea(linea._key, { cantidad: Number(e.target.value) })}
                      inputProps={{ min: 0.001, step: 1 }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small" type="number" fullWidth
                      value={linea.precioUnitario}
                      onChange={(e) => actualizarLinea(linea._key, { precioUnitario: Number(e.target.value) })}
                      inputProps={{ min: 0, step: 0.01 }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small" type="number" fullWidth
                      value={linea.descuento}
                      onChange={(e) => actualizarLinea(linea._key, { descuento: Number(e.target.value) })}
                      inputProps={{ min: 0, step: 0.01 }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight={500}>
                      S/ {calcularImporte(linea).toFixed(2)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Tooltip title="Eliminar línea">
                      <IconButton size="small" color="error" onClick={() => eliminarLinea(linea._key)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Paper>

      {/* Totales + Acciones */}
      <Box display="flex" justifyContent="flex-end" gap={3} flexWrap="wrap">
        {/* Totales */}
        <Paper sx={{ p: 2, minWidth: 280 }}>
          <Typography variant="subtitle2" fontWeight={600} mb={1.5}>Resumen</Typography>
          <Box display="flex" justifyContent="space-between" mb={0.5}>
            <Typography variant="body2" color="text.secondary">Subtotal</Typography>
            <Typography variant="body2">S/ {totales.subtotal.toFixed(2)}</Typography>
          </Box>
          <Box display="flex" justifyContent="space-between" mb={0.5}>
            <Typography variant="body2" color="text.secondary">IGV (18%)</Typography>
            <Typography variant="body2">S/ {totales.igv.toFixed(2)}</Typography>
          </Box>
          {totales.descuentoTotal > 0 && (
            <Box display="flex" justifyContent="space-between" mb={0.5}>
              <Typography variant="body2" color="text.secondary">Descuento total</Typography>
              <Typography variant="body2" color="error.main">-S/ {totales.descuentoTotal.toFixed(2)}</Typography>
            </Box>
          )}
          <Divider sx={{ my: 1 }} />
          <Box display="flex" justifyContent="space-between">
            <Typography variant="subtitle2" fontWeight={700}>Total</Typography>
            <Typography variant="subtitle2" fontWeight={700} color="primary.main">
              S/ {totales.total.toFixed(2)}
            </Typography>
          </Box>
        </Paper>

        {/* Botones */}
        <Box display="flex" flexDirection="column" justifyContent="flex-end" gap={1}>
          <Button variant="outlined" onClick={() => navigate('/ventas')} disabled={guardando}>
            Cancelar
          </Button>
          <Button
            variant="contained" onClick={handleGuardar} disabled={guardando || ventaGuardadaId !== null}
            startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {guardando ? 'Guardando...' : 'Guardar venta'}
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
