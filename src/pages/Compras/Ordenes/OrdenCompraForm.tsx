import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Paper, Typography, TextField, Button, MenuItem, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Autocomplete, Alert, CircularProgress,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

import PageHeader from '../../../shared/components/PageHeader'
import { crearOrden } from '../api/comprasApi'
import type { RegistrarDetalleOrdenCompraDTO, RegistrarOrdenCompraDTO } from '../api/comprasApi'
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

function calcularValoresIgv(l: LineaItem) {
  const importe = Math.max(0, l.cantidad * l.precioUnitario)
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

export default function OrdenCompraForm() {
  const navigate = useNavigate()

  const [proveedores, setProveedores] = useState<ProveedorListadoDTO[]>([])
  const [almacenes, setAlmacenes] = useState<AlmacenDTO[]>([])
  const [productos, setProductos] = useState<ProductoListadoDTO[]>([])
  const [unidades, setUnidades] = useState<UnidadMedidaDTO[]>([])
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true)

  const [proveedorSel, setProveedorSel] = useState<ProveedorListadoDTO | null>(null)
  const [serie, setSerie] = useState('OC')
  const [idAlmacen, setIdAlmacen] = useState<number>(0)
  const [almacenElegido, setAlmacenElegido] = useState(false)
  const [fechaOrden, setFechaOrden] = useState(hoy)
  const [observacion, setObservacion] = useState('')

  const [lineas, setLineas] = useState<LineaItem[]>([nuevaLinea()])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const [pr, al, prod, um] = await Promise.all([
          getProveedoresActivos(), getAlmacenes(), getProductosActivos(), getUnidadesMedida(),
        ])
        setProveedores(pr)
        setAlmacenes(al.filter((a) => a.activo))
        setProductos(prod)
        setUnidades(um)
        const primerAlmacen = al.find((a) => a.activo)
        if (primerAlmacen) setIdAlmacen(primerAlmacen.id)
      } catch (e) {
        setError(mensajeError(e, 'Error al cargar los datos del formulario.'))
      } finally {
        setCargandoCatalogos(false)
      }
    })()
  }, [])

  const totales = useMemo(() => {
    let subtotal = 0, igv = 0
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
    if (!proveedorSel) { setError('Selecciona un proveedor.'); return }
    if (!idAlmacen) { setError('Selecciona un almacén.'); return }
    if (!serie.trim()) { setError('Ingresa la serie de la orden.'); return }
    if (lineas.length === 0) { setError('Agrega al menos un producto.'); return }
    if (lineas.some((l) => !l.idProducto || l.cantidad <= 0)) {
      setError('Todas las líneas deben tener producto y cantidad válida.'); return
    }

    setGuardando(true)
    setError(null)
    try {
      const detalles: RegistrarDetalleOrdenCompraDTO[] = lineas.map((l, i) => {
        const { importe, valorCompra, impuesto } = calcularValoresIgv(l)
        return {
          numeroItem: i + 1,
          idProducto: l.idProducto!,
          idUnidadMedida: l.idUnidadMedida,
          cantidad: l.cantidad,
          importe,
          tipoIgv: l.tipoIgv,
          valorCompra,
          impuesto,
          precioUnitario: l.precioUnitario,
        }
      })

      const dto: RegistrarOrdenCompraDTO = {
        idProveedor: proveedorSel.id,
        fechaOrden,
        idMoneda: 1,
        tipoCambio: 1,
        idAlmacen,
        observacion: observacion || null,
        serie: serie.trim().toUpperCase(),
        detalles,
      }

      await crearOrden(dto)
      navigate('/compras/ordenes')
    } catch (e) {
      setError(mensajeError(e, 'No se pudo registrar la orden. Verifique los datos.'))
    } finally {
      setGuardando(false)
    }
  }

  if (cargandoCatalogos) return (
    <Box display="flex" justifyContent="center" mt={8}><CircularProgress /></Box>
  )

  return (
    <Box>
      <PageHeader
        titulo="Nueva orden de compra"
        subtitulo="Complete los datos para registrar la orden a proveedor"
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="subtitle1" fontWeight={700} mb={2}>Cabecera</Typography>
        <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }} gap={2}>
          <Autocomplete
            options={proveedores}
            getOptionLabel={(p) => p.razonSocial}
            value={proveedorSel}
            onChange={(_, v) => setProveedorSel(v)}
            renderInput={(params) => <TextField {...params} label="Proveedor *" size="small" />}
          />
          <TextField
            label="Serie *" size="small" value={serie}
            onChange={(e) => setSerie(e.target.value.toUpperCase())}
            inputProps={{ maxLength: 10 }}
          />
          <TextField
            select label="Almacén *" size="small" value={idAlmacen}
            onChange={(e) => { setIdAlmacen(Number(e.target.value)); setAlmacenElegido(true) }}
          >
            {almacenes.map((a) => <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>)}
          </TextField>
          <TextField
            label="Fecha orden *" type="date" size="small" value={fechaOrden}
            onChange={(e) => setFechaOrden(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="Observación" size="small" value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            sx={{ gridColumn: { sm: 'span 2', md: 'span 2' } }}
          />
        </Box>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="subtitle1" fontWeight={700}>Productos</Typography>
          <Button size="small" startIcon={<AddIcon />} onClick={() => setLineas((p) => [...p, nuevaLinea()])}>
            Agregar
          </Button>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 200 }}>Producto</TableCell>
                <TableCell sx={{ minWidth: 140 }}>Unidad</TableCell>
                <TableCell align="right" sx={{ width: 90 }}>Cantidad</TableCell>
                <TableCell align="right" sx={{ width: 110 }}>Precio unit.</TableCell>
                <TableCell sx={{ minWidth: 160 }}>Tipo IGV</TableCell>
                <TableCell align="right" sx={{ width: 110 }}>Importe</TableCell>
                <TableCell sx={{ width: 48 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {lineas.map((linea) => {
                const { importe } = calcularValoresIgv(linea)
                return (
                  <TableRow key={linea._key}>
                    <TableCell>
                      <Autocomplete
                        options={productos}
                        getOptionLabel={(p) => p.descripcion}
                        size="small"
                        value={productos.find((p) => p.id === linea.idProducto) ?? null}
                        onChange={(_, v) => seleccionarProducto(linea._key, v)}
                        renderInput={(params) => <TextField {...params} placeholder="Buscar..." />}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        select size="small" fullWidth value={linea.idUnidadMedida || ''}
                        onChange={(e) => actualizarLinea(linea._key, { idUnidadMedida: Number(e.target.value) })}
                      >
                        {unidades.map((u) => <MenuItem key={u.id} value={u.id}>{u.nombre}</MenuItem>)}
                      </TextField>
                    </TableCell>
                    <TableCell>
                      <TextField
                        type="number" size="small" inputProps={{ min: 0.01, step: 0.01, style: { textAlign: 'right' } }}
                        value={linea.cantidad}
                        onChange={(e) => actualizarLinea(linea._key, { cantidad: parseFloat(e.target.value) || 0 })}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        type="number" size="small" inputProps={{ min: 0, step: 0.01, style: { textAlign: 'right' } }}
                        value={linea.precioUnitario}
                        onChange={(e) => actualizarLinea(linea._key, { precioUnitario: parseFloat(e.target.value) || 0 })}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        select size="small" fullWidth value={linea.tipoIgv}
                        onChange={(e) => actualizarLinea(linea._key, { tipoIgv: e.target.value })}
                      >
                        {TIPOS_IGV.map((t) => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
                      </TextField>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>{`S/ ${importe.toFixed(2)}`}</Typography>
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small" color="error"
                        onClick={() => setLineas((p) => p.filter((l) => l._key !== linea._key))}
                        disabled={lineas.length === 1}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>

        <Box mt={2} display="flex" justifyContent="flex-end">
          <Box minWidth={240}>
            <Box display="flex" justifyContent="space-between" mb={0.5}>
              <Typography variant="body2" color="text.secondary">Subtotal</Typography>
              <Typography variant="body2">{`S/ ${totales.subtotal.toFixed(2)}`}</Typography>
            </Box>
            <Box display="flex" justifyContent="space-between" mb={0.5}>
              <Typography variant="body2" color="text.secondary">IGV</Typography>
              <Typography variant="body2">{`S/ ${totales.igv.toFixed(2)}`}</Typography>
            </Box>
            <Divider sx={{ my: 1 }} />
            <Box display="flex" justifyContent="space-between">
              <Typography fontWeight={700}>Total</Typography>
              <Typography fontWeight={700} color="primary.main">{`S/ ${totales.total.toFixed(2)}`}</Typography>
            </Box>
          </Box>
        </Box>
      </Paper>

      <Box display="flex" gap={2} justifyContent="flex-end">
        <Button
          variant="outlined" startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/compras/ordenes')} disabled={guardando}
        >
          Cancelar
        </Button>
        <Button
          variant="contained" color="primary" onClick={handleGuardar}
          disabled={guardando} startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {guardando ? 'Registrando...' : 'Registrar orden'}
        </Button>
      </Box>
    </Box>
  )
}
