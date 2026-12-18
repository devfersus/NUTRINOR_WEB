import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, Chip, IconButton, Tooltip,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import ConfirmarEliminar from '../../../shared/components/ConfirmarEliminar'
import OrdenCompraDetalle from './OrdenCompraDetalle'

import { getOrdenes, eliminarOrden } from '../api/comprasApi'
import type { OrdenCompraListadoDTO } from '../api/comprasApi'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'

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

export default function OrdenCompraList() {
  const nombreProveedor = useNombres('proveedores')
  const navigate = useNavigate()
  const [data, setData] = useState<RespuestaPaginada<OrdenCompraListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [eliminarId, setEliminarId] = useState<number | null>(null)
  const [eliminando, setEliminando] = useState(false)

  const [detalleId, setDetalleId] = useState<number | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getOrdenes({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las órdenes de compra.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarOrden(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar la orden.'))
    } finally {
      setEliminando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Órdenes de compra"
        subtitulo="Seguimiento de órdenes a proveedores"
        accionExtra={(
          <BotonExcel
            nombre="Órdenes de compra"
            filas={(p) => getOrdenes({ ...p, busqueda })}
            columnas={[
              { titulo: 'N° comprobante', valor: (x) => x.numeroComprobante ?? `${x.serie}-${String(x.correlativo).padStart(8, '0')}` },
              { titulo: 'Fecha', valor: (x) => x.fechaOrden, tipo: 'fecha' },
              { titulo: 'Proveedor', valor: (x) => nombreProveedor(x.idProveedor) },
              { titulo: 'Total', valor: (x) => x.total, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => x.estado },
            ]}
          />
        )}
        labelBoton="Nueva orden"
        onAgregar={() => navigate('/compras/ordenes/nueva')}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por número de orden..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>N° Comprobante</TableCell>
                <TableCell>Serie</TableCell>
                <TableCell>Fecha orden</TableCell>
                <TableCell>Proveedor (ID)</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={7} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay órdenes de compra registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((orden) => (
                  <TableRow
                    key={orden.id} hover sx={{ cursor: 'pointer' }}
                    onClick={() => setDetalleId(orden.id)}
                  >
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace" fontWeight={500}>
                        {orden.numeroComprobante ?? `${orden.serie}-${String(orden.correlativo).padStart(8, '0')}`}
                      </Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2">{orden.serie}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(orden.fechaOrden)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{nombreProveedor(orden.idProveedor)}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>{formatMoney(orden.total)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={orden.estado}
                        size="small"
                        color={estadoColor[orden.estado] ?? 'default'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="Eliminar">
                        <IconButton size="small" color="error" onClick={() => setEliminarId(orden.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
          </Table>
        </TableContainer>

        {data && (
          <PaginacionTabla total={data.total} pagina={pagina} tamanoPagina={data.tamanoPagina}
            totalPaginas={data.totalPaginas} onChange={setPagina} />
        )}
      </Paper>

      <OrdenCompraDetalle id={detalleId} open={!!detalleId} onClose={() => setDetalleId(null)} />

      <ConfirmarEliminar
        open={!!eliminarId}
        mensaje="La orden de compra será eliminada. Esta acción no se puede deshacer."
        onConfirmar={handleEliminar}
        onCancelar={() => setEliminarId(null)}
        cargando={eliminando}
      />
    </Box>
  )
}
