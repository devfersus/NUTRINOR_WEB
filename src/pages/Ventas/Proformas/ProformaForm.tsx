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
  getSeriesVenta, getAfectacionesIgv, crearProforma,
} from '../api/ventasApi'
import type { SerieDTO, AfectacionIgvDTO, RegistrarDetalleProformaDTO } from '../interface/IVenta'
import { getClientesActivos } from '../../Contactos/api/contactosApi'
import type { ClienteListadoDTO } from '../../Contactos/interface/IContacto'
import { getAlmacenes, getProductosActivos, getUnidadesMedida } from '../../Inventario/api/inventarioApi'
import type { AlmacenDTO, ProductoListadoDTO, UnidadMedidaDTO } from '../../Inventario/interface/IInventario'
import { almacenHabitual } from '../../../shared/utils/almacenHabitual'
import { mensajeError } from '../../../shared/api/errores'
import { hoyISO } from '../../../shared/utils/fechas'

const hoy = hoyISO()

interface LineaItem {
  _key: number
  idProducto: number | null
  idAlmacen: number
  idUnidadMedida: number
  idAfectacionIgv: number
  cantidad: number
  precioUnitario: number
  descuento: number
}

let keySeq = 0
function nuevaLinea(idAlmacen: number): LineaItem {
  return {
    _key: ++keySeq,
    idProducto: null,
    idAlmacen,
    idUnidadMedida: 0,
    idAfectacionIgv: 1,
    cantidad: 1,
    precioUnitario: 0,
    descuento: 0,
  }
}

function calcularImporte(l: LineaItem) {
  return Math.max(0, l.cantidad * l.precioUnitario - l.descuento)
}

// IDs de afectación IGV que aplican impuesto (id=1: IGV 18%, id=2-3: gravadas gratuitas)
const AFECTACIONES_CON_IGV = new Set([1, 2, 3])

export default function ProformaForm() {
  const navigate = useNavigate()

  const [series, setSeries] = useState<SerieDTO[]>([])
  const [afectaciones, setAfectaciones] = useState<AfectacionIgvDTO[]>([])
  const [clientes, setClientes] = useState<ClienteListadoDTO[]>([])
  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true)

  const [idSerie, setIdSerie] = useState<number>(0)
  const [clienteSeleccionado, setClienteSeleccionado] = useState<ClienteListadoDTO | null>(null)
  const [idAlmacen, setIdAlmacen] = useState<number>(0)
  const [fechaEmision, setFechaEmision] = useState(hoy)
  const [fechaExpiracion, setFechaExpiracion] = useState('')
  const [igvIncluido, setIgvIncluido] = useState(false)
  const [observacion, setObservacion] = useState('')

  const [lineas, setLineas] = useState<LineaItem[]>([])

  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const [sr, af, cl, al, pr, um] = await Promise.all([
          getSeriesVenta(),
          getAfectacionesIgv(),
          getClientesActivos(),
          getAlmacenes(),
          getProductosActivos(),
          getUnidadesMedida(),
        ])
        setSeries(sr.filter((s) => s.activo))
        setAfectaciones(af)
        setClientes(cl)
        setAlmacenes(al.filter((a) => a.activo))
        setProductos(pr)
        setUnidades(um)

        const primerAlmacen = al.find((a) => a.activo)
        if (primerAlmacen) {
          setIdAlmacen(primerAlmacen.id)
          setLineas([nuevaLinea(primerAlmacen.id)])
        }
        const primeraSerie = sr.find((s) => s.activo)
        if (primeraSerie) setIdSerie(primeraSerie.id)
      } catch (e) {
        setError(mensajeError(e, 'Error al cargar los datos del formulario.'))
      } finally {
        setCargandoCatalogos(false)
      }
    })()
  }, [])

  // Las líneas cuyo producto tiene almacén habitual, o que se cambiaron a mano, conservan el suyo
  function cambiarAlmacen(nuevo: number) {
    setLineas((prev) => prev.map((l) => {
      const habitual = almacenHabitual(productos.find((p) => p.id === l.idProducto), almacenes)
      return l.idAlmacen === idAlmacen && !habitual ? { ...l, idAlmacen: nuevo } : l
    }))
    setIdAlmacen(nuevo)
  }

  const totales = useMemo(() => {
    let subtotal = 0
    let igv = 0

    for (const l of lineas) {
      const importe = calcularImporte(l)
      if (igvIncluido) {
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
      total: Math.round((subtotal + igv) * 100) / 100,
    }
  }, [lineas, igvIncluido])

  function actualizarLinea(key: number, cambios: Partial<LineaItem>) {
    setLineas((prev) => prev.map((l) => l._key === key ? { ...l, ...cambios } : l))
  }

  function seleccionarProducto(key: number, producto: ProductoListadoDTO | null) {
    if (!producto) {
      actualizarLinea(key, { idProducto: null, precioUnitario: 0, idUnidadMedida: 0, idAlmacen })
      return
    }
    actualizarLinea(key, {
      idProducto: producto.id,
      precioUnitario: producto.precioVenta,
      idUnidadMedida: producto.idUnidadMedida,
      idAlmacen: almacenHabitual(producto, almacenes) ?? idAlmacen,
      idAfectacionIgv: 1,
    })
  }

  async function handleGuardar() {
    if (!clienteSeleccionado) { setError('Selecciona un cliente.'); return }
    if (!idAlmacen) { setError('Selecciona un almacén.'); return }
    if (!idSerie) { setError('Selecciona una serie.'); return }
    if (lineas.length === 0) { setError('Agrega al menos un producto.'); return }
    if (lineas.some((l) => !l.idProducto || l.cantidad <= 0)) {
      setError('Todas las líneas deben tener producto y cantidad válida.'); return
    }

    setGuardando(true)
    setError(null)

    const serieObj = series.find((s) => s.id === idSerie)

    try {
      const detalles: RegistrarDetalleProformaDTO[] = lineas.map((l, i) => ({
        numeroItem: i + 1,
        idProducto: l.idProducto!,
        idAlmacen: l.idAlmacen,
        idUnidadMedida: l.idUnidadMedida,
        idAfectacionIgv: l.idAfectacionIgv,
        cantidad: l.cantidad,
        precioUnitario: l.precioUnitario,
        descuento: l.descuento,
      }))

      await crearProforma({
        idSerie,
        serie: serieObj?.serie ?? '',
        idCliente: clienteSeleccionado.id,
        idMoneda: 1,
        fechaEmision,
        fechaExpiracion: fechaExpiracion || null,
        observacion: observacion || null,
        igvIncluido,
        tipoImpresion: 'A4',
        subtotal: totales.subtotal,
        igv: totales.igv,
        total: totales.total,
        detalles,
      })
      navigate('/ventas/proformas')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? 'No se pudo guardar la proforma. Verifica los datos.')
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
      <Box display="flex" alignItems="center" gap={2} mb={3}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/ventas/proformas')} variant="outlined" size="small">
          Volver
        </Button>
        <Box>
          <Typography variant="h5" fontWeight={600}>Nueva Proforma</Typography>
          <Typography variant="body2" color="text.secondary">Registrar una cotización / presupuesto a cliente</Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {/* Cabecera */}
      <Paper sx={{ p: 3, mb: 2 }}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Datos de la proforma</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select label="Serie *" fullWidth size="small"
              value={idSerie}
              onChange={(e) => setIdSerie(Number(e.target.value))}
            >
              {series.length === 0
                ? <MenuItem value={0} disabled>No hay series disponibles</MenuItem>
                : series.map((s) => (
                  <MenuItem key={s.id} value={s.id}>{s.serie} — {s.nombreTipoComprobante}</MenuItem>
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
              label="Fecha expiración" type="date" fullWidth size="small"
              value={fechaExpiracion}
              onChange={(e) => setFechaExpiracion(e.target.value)}
              InputLabelProps={{ shrink: true }}
              helperText="Opcional"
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

          <Grid item xs={12} sm={6} md={5}>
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
        </Grid>
      </Paper>

      {/* Líneas de productos */}
      <Paper sx={{ p: 3, mb: 2 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="subtitle1" fontWeight={600}>Productos</Typography>
          <Button size="small" startIcon={<AddIcon />} onClick={() => setLineas((p) => [...p, nuevaLinea(idAlmacen)])} variant="outlined">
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
                      <IconButton size="small" color="error" onClick={() => setLineas((p) => p.filter((l) => l._key !== linea._key))}>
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
          <Divider sx={{ my: 1 }} />
          <Box display="flex" justifyContent="space-between">
            <Typography variant="subtitle2" fontWeight={700}>Total</Typography>
            <Typography variant="subtitle2" fontWeight={700} color="primary.main">
              S/ {totales.total.toFixed(2)}
            </Typography>
          </Box>
        </Paper>

        <Box display="flex" flexDirection="column" justifyContent="flex-end" gap={1}>
          <Button variant="outlined" onClick={() => navigate('/ventas/proformas')} disabled={guardando}>
            Cancelar
          </Button>
          <Button
            variant="contained" onClick={handleGuardar} disabled={guardando}
            startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {guardando ? 'Guardando...' : 'Guardar proforma'}
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
