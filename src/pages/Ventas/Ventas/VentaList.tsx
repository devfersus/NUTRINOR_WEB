import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, Chip, IconButton, Tooltip,
  ToggleButtonGroup, ToggleButton,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import ConfirmarEliminar from '../../../shared/components/ConfirmarEliminar'
import VentaDetalle from './VentaDetalle'

import { getVentas, eliminarVenta } from '../api/ventasApi'
import type { VentaListadoDTO } from '../api/ventasApi'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { parseFecha } from '../../../shared/utils/fechas'

function formatMoney(v: number) {
  return `S/ ${v.toFixed(2)}`
}

function formatFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  GUARDADA: 'info',
  PENDIENTE: 'warning',
  PAGADO: 'success',
  ELIMINADA: 'error',
}

const ESTADOS = ['', 'GUARDADA', 'PENDIENTE', 'PAGADO', 'ELIMINADA']
const LABEL_ESTADOS: Record<string, string> = {
  '': 'Todas', GUARDADA: 'Guardadas', PENDIENTE: 'Pendientes', PAGADO: 'Pagadas', ELIMINADA: 'Eliminadas',
}

export default function VentaList() {
  const navigate = useNavigate()
  const [data, setData] = useState<RespuestaPaginada<VentaListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('')

  const [eliminarId, setEliminarId] = useState<number | null>(null)
  const [eliminando, setEliminando] = useState(false)

  const [detalleId, setDetalleId] = useState<number | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getVentas({
        pagina, tamanoPagina: 20, busqueda,
        ...(estadoFiltro ? { estado: estadoFiltro } : {}),
      })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las ventas.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda, estadoFiltro])

  useEffect(() => { void cargar() }, [cargar])

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarVenta(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar la venta.'))
    } finally {
      setEliminando(false)
    }
  }

  // Las ventas eliminadas no suman al monto
  const totalVentas = data?.items.filter((v) => v.estado !== 'ELIMINADA').reduce((sum, v) => sum + v.total, 0) ?? 0

  return (
    <Box>
      <PageHeader
        titulo="Ventas"
        subtitulo="Registro y seguimiento de ventas"
        accionExtra={(
          <BotonExcel
            nombre="Ventas"
            filas={(p) => getVentas({ ...p, busqueda, ...(estadoFiltro ? { estado: estadoFiltro } : {}) })}
            columnas={[
              { titulo: 'N° comprobante', valor: (x) => x.numeroComprobante },
              { titulo: 'Fecha', valor: (x) => x.fechaEmision, tipo: 'fecha' },
              { titulo: 'Cliente', valor: (x) => x.nombreCliente },
              { titulo: 'Documento', valor: (x) => x.documentoCliente },
              { titulo: 'Tipo', valor: (x) => x.nombreTipoComprobante },
              { titulo: 'Condición', valor: (x) => x.esCredito ? 'Crédito' : 'Contado' },
              { titulo: 'Total', valor: (x) => x.total, tipo: 'dinero' },
              { titulo: 'Saldo', valor: (x) => x.saldoPendiente, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => x.estado },
            ]}
          />
        )}
        labelBoton="Nueva venta"
        onAgregar={() => navigate('/ventas/nueva')}
      />

      {data && (
        <Box display="flex" gap={2} mb={3} flexWrap="wrap">
          <Paper sx={{ p: 2, minWidth: 200 }}>
            <Typography variant="caption" color="text.secondary" textTransform="uppercase" fontWeight={600}>
              Total registros
            </Typography>
            <Typography variant="h4" fontWeight={700} color="primary.main">{data.total}</Typography>
          </Paper>
          <Paper sx={{ p: 2, minWidth: 200 }}>
            <Typography variant="caption" color="text.secondary" textTransform="uppercase" fontWeight={600}>
              Monto (página actual)
            </Typography>
            <Typography variant="h4" fontWeight={700} color="success.main">{formatMoney(totalVentas)}</Typography>
          </Paper>
        </Box>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider" display="flex" gap={2} flexWrap="wrap" alignItems="center">
          <BuscadorTabla
            placeholder="Buscar por comprobante, cliente..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
          <ToggleButtonGroup
            size="small" value={estadoFiltro} exclusive
            onChange={(_, v) => { if (v !== null) { setEstadoFiltro(v); setPagina(1) } }}
          >
            {ESTADOS.map((e) => (
              <ToggleButton key={e} value={e} sx={{ fontSize: 12, px: 1.5 }}>
                {LABEL_ESTADOS[e]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>N° Comprobante</TableCell>
                <TableCell>Fecha</TableCell>
                <TableCell>Cliente</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell align="right">Saldo</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={8} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay ventas registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((venta) => (
                  <TableRow
                    key={venta.id} hover sx={{ cursor: 'pointer' }}
                    onClick={() => setDetalleId(venta.id)}
                  >
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace" fontWeight={500}>
                        {venta.numeroComprobante}
                      </Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(venta.fechaEmision)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{venta.nombreCliente ?? '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{venta.nombreTipoComprobante}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>{formatMoney(venta.total)}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" color={venta.saldoPendiente > 0 ? 'error.main' : 'text.secondary'}>
                        {venta.saldoPendiente > 0 ? formatMoney(venta.saldoPendiente) : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={venta.estado} size="small"
                        color={estadoColor[venta.estado] ?? 'default'} variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="Eliminar">
                        <IconButton size="small" color="error" onClick={() => setEliminarId(venta.id)}>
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

      <VentaDetalle id={detalleId} open={!!detalleId} onClose={() => setDetalleId(null)} onCambio={() => void cargar()} />

      <ConfirmarEliminar
        open={!!eliminarId}
        mensaje="La venta será eliminada. Esta acción no se puede deshacer."
        onConfirmar={handleEliminar}
        onCancelar={() => setEliminarId(null)}
        cargando={eliminando}
      />
    </Box>
  )
}
