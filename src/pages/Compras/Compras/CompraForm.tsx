import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Paper, Grid, TextField, MenuItem, Typography, Button, Divider,
  Table, TableHead, TableRow, TableCell, TableBody, IconButton,
  Tooltip, Alert, CircularProgress, Autocomplete,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

import { getTiposDocumentoCompra, crearCompra } from '../api/comprasApi'
import type { TipoDocumentoCompraDTO, RegistrarDetalleCompraDTO } from '../interface/ICompra'
import { getProveedoresActivos } from '../../Contactos/api/contactosApi'
import type { ProveedorListadoDTO } from '../../Contactos/interface/IContacto'
import { getAlmacenes, getProductosActivos, getUnidadesMedida } from '../../Inventario/api/inventarioApi'
import type { AlmacenDTO, ProductoListadoDTO, UnidadMedidaDTO } from '../../Inventario/interface/IInventario'
import { almacenHabitual } from '../../../shared/utils/almacenHabitual'
import { mensajeError } from '../../../shared/api/errores'
import { hoyISO } from '../../../shared/utils/fechas'

const hoy = hoyISO()

interface LineaItem {
  _key: number
  idProducto: number | null
  idUnidadMedida: number
  cantidad: number
  precioUnitario: number
  tipoIgv: string
}

let keySeq = 0
function nuevaLinea(): LineaItem {
  return { _key: ++keySeq, idProducto: null, idUnidadMedida: 0, cantidad: 1, precioUnitario: 0, tipoIgv: 'INCLUIDO' }
}

function calcularImporte(l: LineaItem) {
  return Math.max(0, l.cantidad * l.precioUnitario)
}

function calcularValoresIgv(l: LineaItem) {
  const importe = calcularImporte(l)
  // Igual que fn_igv_linea en la base de datos:
  //   INCLUIDO  → el precio ya trae IGV: base = importe / 1.18
  //   ADICIONAL → el IGV se suma al precio: base = importe, IGV = 18 %
  if (l.tipoIgv === 'INCLUIDO') {
    const valorCompra = Math.round((importe / 1.18) * 10000) / 10000
    return { importe, valorCompra, impuesto: importe - valorCompra }
  }
  if (l.tipoIgv === 'ADICIONAL') {
    return { importe, valorCompra: importe, impuesto: Math.round(importe * 0.18 * 10000) / 10000 }
  }
  // 'SIN_IGV'
  return { importe, valorCompra: importe, impuesto: 0 }
}

const TIPOS_IGV = [
  { value: 'INCLUIDO', label: 'Con IGV (incluido en precio)' },
  { value: 'ADICIONAL', label: 'IGV adicional al precio' },
  { value: 'SIN_IGV', label: 'Sin IGV' },
]

export default function CompraForm() {
  const navigate = useNavigate()

  // Catálogos
  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumentoCompraDTO[]>([])
  const [proveedores, setProveedores] = useState<ProveedorListadoDTO[]>([])
  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true)

  // Cabecera
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState<ProveedorListadoDTO | null>(null)
  const [tipoCompra, setTipoCompra] = useState<string>('CONTADO')
  const [fechaCompra, setFechaCompra] = useState(hoy)
  const [idTipoDocumento, setIdTipoDocumento] = useState<number>(0)
  const [numeroDocumento, setNumeroDocumento] = useState('')
  const [idAlmacen, setIdAlmacen] = useState<number>(0)
  const [almacenElegido, setAlmacenElegido] = useState(false)
  const [fechaVencimiento, setFechaVencimiento] = useState('')
  const [observacion, setObservacion] = useState('')

  // Líneas
  const [lineas, setLineas] = useState<LineaItem[]>([nuevaLinea()])

  // Estado
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const [td, pr, al, prod, um] = await Promise.all([
          getTiposDocumentoCompra(),
          getProveedoresActivos(),
          getAlmacenes(),
          getProductosActivos(),
          getUnidadesMedida(),
        ])
        setTiposDocumento(td.filter((t) => t.activo))
        setProveedores(pr)
        setAlmacenes(al.filter((a) => a.activo))
        setProductos(prod)
        setUnidades(um)

        const primerTipo = td.find((t) => t.activo)
        if (primerTipo) setIdTipoDocumento(primerTipo.id)
        const primerAlmacen = al.find((a) => a.activo)
        if (primerAlmacen) setIdAlmacen(primerAlmacen.id)
      } catch (e) {
        setError(mensajeError(e, 'Error al cargar los datos del formulario.'))
      } finally {
        setCargandoCatalogos(false)
      }
    })()
  }, [])

  // Totales calculados en tiempo real
  const totales = useMemo(() => {
    let subtotal = 0
    let igv = 0
    for (const l of lineas) {
      const { valorCompra, impuesto } = calcularValoresIgv(l)
      subtotal += valorCompra
      igv += impuesto
    }
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      igv: Math.round(igv * 100) / 100,
      total: Math.round((subtotal + igv) * 100) / 100,
    }
  }, [lineas])

  function agregarLinea() {
    setLineas((prev) => [...prev, nuevaLinea()])
  }

  function eliminarLinea(key: number) {
    setLineas((prev) => prev.filter((l) => l._key !== key))
  }

  function actualizarLinea(key: number, cambios: Partial<LineaItem>) {
    setLineas((prev) => prev.map((l) => l._key === key ? { ...l, ...cambios } : l))
  }

  function seleccionarProducto(key: number, producto: ProductoListadoDTO | null) {
    if (!producto) {
      actualizarLinea(key, { idProducto: null, precioUnitario: 0, idUnidadMedida: 0 })
      return
    }
    actualizarLinea(key, {
      idProducto: producto.id,
      precioUnitario: producto.precioCompra,
      idUnidadMedida: producto.idUnidadMedida,
    })
    // La compra lleva un solo almacén: se propone el habitual del primer producto, si no se eligió otro a mano
    const esPrimero = lineas.every((l) => l._key === key || l.idProducto == null)
    const habitual = almacenHabitual(producto, almacenes)
    if (esPrimero && habitual && !almacenElegido) setIdAlmacen(habitual)
  }

  async function handleGuardar() {
    if (!proveedorSeleccionado) { setError('Selecciona un proveedor.'); return }
    if (!idAlmacen) { setError('Selecciona un almacén.'); return }
    if (!idTipoDocumento) { setError('Selecciona un tipo de documento.'); return }
    if (lineas.length === 0) { setError('Agrega al menos un producto.'); return }
    const lineasInvalidas = lineas.filter((l) => !l.idProducto || l.cantidad <= 0)
    if (lineasInvalidas.length > 0) { setError('Todas las líneas deben tener producto y cantidad válida.'); return }
    if (tipoCompra === 'CREDITO' && !fechaVencimiento) { setError('Ingresa la fecha de vencimiento para compras a crédito.'); return }

    setGuardando(true)
    setError(null)

    try {
      const detalles: RegistrarDetalleCompraDTO[] = lineas.map((l, i) => {
        const { importe, valorCompra, impuesto } = calcularValoresIgv(l)
        return {
          numeroItem: i + 1,
          idProducto: l.idProducto!,
          idUnidadMedida: l.idUnidadMedida,
          cantidad: l.cantidad,
          cantidadBase: l.cantidad,
          importe,
          tipoIgv: l.tipoIgv,
          valorCompra: Math.round(valorCompra * 100) / 100,
          impuesto: Math.round(impuesto * 100) / 100,
          precioUnitario: l.precioUnitario,
          gasto: 0,
          costoUnitario: l.cantidad > 0 ? Math.round((importe / l.cantidad) * 100) / 100 : 0,
          esRegalo: false,
          preciosUnidad: [],
        }
      })

      await crearCompra({
        idProveedor: proveedorSeleccionado.id,
        tipoCompra,
        fechaCompra,
        idTipoDocumentoCompra: idTipoDocumento,
        numeroDocumento: numeroDocumento || null,
        idMoneda: 1,
        tipoCambio: 1,
        idAlmacen,
        fechaVencimiento: tipoCompra === 'CREDITO' ? fechaVencimiento : null,
        observacion: observacion || null,
        detalles,
        gastos: [],
      })
      navigate('/compras')
    } catch (e) {
      setError(mensajeError(e, 'No se pudo registrar la compra. Verifica los datos e inténtalo de nuevo.'))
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
      {/* Encabezado */}
      <Box display="flex" alignItems="center" gap={2} mb={3}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/compras')} variant="outlined" size="small">
          Volver
        </Button>
        <Box>
          <Typography variant="h5" fontWeight={600}>Nueva Compra</Typography>
          <Typography variant="body2" color="text.secondary">Registrar una nueva compra a proveedor</Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {/* Cabecera */}
      <Paper sx={{ p: 3, mb: 2 }}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Datos de la compra</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={4}>
            <Autocomplete
              options={proveedores}
              getOptionLabel={(p) => `${p.razonSocial}${p.numeroDocumento ? ` - ${p.numeroDocumento}` : ''}`}
              value={proveedorSeleccionado}
              onChange={(_, val) => setProveedorSeleccionado(val)}
              renderInput={(params) => (
                <TextField {...params} label="Proveedor *" size="small" />
              )}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              select label="Tipo compra *" fullWidth size="small"
              value={tipoCompra}
              onChange={(e) => setTipoCompra(e.target.value)}
            >
              <MenuItem value="CONTADO">Contado</MenuItem>
              <MenuItem value="CREDITO">Crédito</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              label="Fecha compra *" type="date" fullWidth size="small"
              value={fechaCompra}
              onChange={(e) => setFechaCompra(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          {tipoCompra === 'CREDITO' && (
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                label="Fecha vencimiento *" type="date" fullWidth size="small"
                value={fechaVencimiento}
                onChange={(e) => setFechaVencimiento(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          )}
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              select label="Almacén *" fullWidth size="small"
              value={idAlmacen}
              onChange={(e) => { setIdAlmacen(Number(e.target.value)); setAlmacenElegido(true) }}
            >
              {almacenes.map((a) => (
                <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select label="Tipo documento *" fullWidth size="small"
              value={idTipoDocumento}
              onChange={(e) => setIdTipoDocumento(Number(e.target.value))}
            >
              {tiposDocumento.map((t) => (
                <MenuItem key={t.id} value={t.id}>{t.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              label="Número documento" fullWidth size="small"
              value={numeroDocumento}
              onChange={(e) => setNumeroDocumento(e.target.value)}
              placeholder="Ej: F001-00001"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              label="Observación" fullWidth size="small"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
          </Grid>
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
                <TableCell sx={{ minWidth: 130 }}>Unidad medida</TableCell>
                <TableCell sx={{ minWidth: 90 }}>Cantidad</TableCell>
                <TableCell sx={{ minWidth: 110 }}>Precio unit.</TableCell>
                <TableCell sx={{ minWidth: 200 }}>Tipo IGV</TableCell>
                <TableCell align="right" sx={{ minWidth: 100 }}>Importe</TableCell>
                <TableCell sx={{ width: 48 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {lineas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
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
                      select size="small" fullWidth
                      value={linea.tipoIgv}
                      onChange={(e) => actualizarLinea(linea._key, { tipoIgv: e.target.value })}
                    >
                      {TIPOS_IGV.map((t) => (
                        <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>
                      ))}
                    </TextField>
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
        <Paper sx={{ p: 2, minWidth: 280 }}>
          <Typography variant="subtitle2" fontWeight={600} mb={1.5}>Resumen</Typography>
          <Box display="flex" justifyContent="space-between" mb={0.5}>
            <Typography variant="body2" color="text.secondary">Subtotal (sin IGV)</Typography>
            <Typography variant="body2">S/ {totales.subtotal.toFixed(2)}</Typography>
          </Box>
          <Box display="flex" justifyContent="space-between" mb={0.5}>
            <Typography variant="body2" color="text.secondary">IGV</Typography>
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
          <Button variant="outlined" onClick={() => navigate('/compras')} disabled={guardando}>
            Cancelar
          </Button>
          <Button
            variant="contained" onClick={handleGuardar} disabled={guardando}
            startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {guardando ? 'Registrando...' : 'Registrar compra'}
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
