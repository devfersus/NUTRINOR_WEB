import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, Chip, IconButton, Tooltip,
  ToggleButtonGroup, ToggleButton,
} from '@mui/material'
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined'
import DeleteIcon from '@mui/icons-material/Delete'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import ConfirmarEliminar from '../../../shared/components/ConfirmarEliminar'
import CompraDetalle from './CompraDetalle'

import { getCompras, verificarCompra, eliminarCompra } from '../api/comprasApi'
import { useNombres } from '../../../shared/hooks/useNombres'
import type { CompraListadoDTO } from '../api/comprasApi'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { parseFecha } from '../../../shared/utils/fechas'

function formatMoney(v: number) { return `S/ ${v.toFixed(2)}` }
function formatFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

const estadoColor: Record<string, 'default' | 'warning' | 'success' | 'error' | 'info'> = {
  BORRADOR: 'info',
  PENDIENTE: 'warning',
  PAGADO: 'success',
  ELIMINADO: 'error',
}

const ESTADOS = ['', 'BORRADOR', 'PENDIENTE', 'PAGADO', 'ELIMINADO']
const LABEL_ESTADOS: Record<string, string> = {
  '': 'Todas', BORRADOR: 'Borradores', PENDIENTE: 'Pendientes', PAGADO: 'Pagadas', ELIMINADO: 'Eliminadas',
}

export default function CompraList() {
  const nombreProveedor = useNombres('proveedores')
  const navigate = useNavigate()
  const [data, setData] = useState<RespuestaPaginada<CompraListadoDTO> | null>(null)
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
      const resultado = await getCompras({
        pagina, tamanoPagina: 20, busqueda,
        ...(estadoFiltro ? { estado: estadoFiltro } : {}),
      })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las compras.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda, estadoFiltro])

  useEffect(() => { void cargar() }, [cargar])

  async function handleVerificar(id: number) {
    try {
      await verificarCompra(id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo verificar la compra.'))
    }
  }

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarCompra(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'No se pudo eliminar la compra.'
      setError(detail)
      setEliminarId(null)
    } finally {
      setEliminando(false)
    }
  }

  const totalCompras = data?.items.filter((c) => c.estado !== 'ELIMINADO').reduce((sum, c) => sum + c.total, 0) ?? 0

  return (
    <Box>
      <PageHeader
        titulo="Compras"
        subtitulo="Registro de compras a proveedores"
        accionExtra={(
          <BotonExcel
            nombre="Compras"
            filas={(p) => getCompras({ ...p, busqueda, ...(estadoFiltro ? { estado: estadoFiltro } : {}) })}
            columnas={[
              { titulo: 'N° documento', valor: (x) => x.numeroDocumento },
              { titulo: 'Fecha', valor: (x) => x.fechaCompra, tipo: 'fecha' },
              { titulo: 'Proveedor', valor: (x) => nombreProveedor(x.idProveedor) },
              { titulo: 'Tipo', valor: (x) => x.tipoCompra },
              { titulo: 'Total', valor: (x) => x.total, tipo: 'dinero' },
              { titulo: 'Pagado', valor: (x) => x.montoPagado, tipo: 'dinero' },
              { titulo: 'Saldo', valor: (x) => x.saldoPendiente, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => x.estado },
            ]}
          />
        )}
        labelBoton="Nueva compra"
        onAgregar={() => navigate('/compras/nueva')}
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
            <Typography variant="h4" fontWeight={700} color="success.main">{formatMoney(totalCompras)}</Typography>
          </Paper>
        </Box>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider" display="flex" gap={2} flexWrap="wrap" alignItems="center">
          <BuscadorTabla
            placeholder="Buscar por documento, proveedor..."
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
                <TableCell>N° Documento</TableCell>
                <TableCell>Fecha</TableCell>
                <TableCell>Proveedor</TableCell>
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
                      <Typography color="text.secondary">No hay compras registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((compra) => (
                  <TableRow
                    key={compra.id} hover sx={{ cursor: 'pointer' }}
                    onClick={() => setDetalleId(compra.id)}
                  >
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace" fontWeight={500}>
                        {compra.numeroDocumento ?? '—'}
                      </Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(compra.fechaCompra)}</Typography></TableCell>
                    <TableCell>
                      <Typography variant="body2">{nombreProveedor(compra.idProveedor)}</Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2">{compra.tipoCompra}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>{formatMoney(compra.total)}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" color={compra.saldoPendiente > 0 ? 'error.main' : 'text.secondary'}>
                        {compra.saldoPendiente > 0 ? formatMoney(compra.saldoPendiente) : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={compra.estado}
                        size="small"
                        color={estadoColor[compra.estado] ?? 'default'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                      <Box display="flex" gap={0.5} justifyContent="center">
                        {!compra.verificado && (
                          <Tooltip title="Verificar compra">
                            <IconButton size="small" color="success" onClick={() => handleVerificar(compra.id)}>
                              <VerifiedOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {compra.estado !== 'ELIMINADO' && (
                          <Tooltip title={compra.estado === 'BORRADOR' ? 'Eliminar borrador' : 'Eliminar (devuelve el stock y anula los pagos)'}>
                            <IconButton size="small" color="error" onClick={() => setEliminarId(compra.id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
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

      <CompraDetalle id={detalleId} open={!!detalleId} onClose={() => setDetalleId(null)} onCambio={() => void cargar()} />

      <ConfirmarEliminar
        open={!!eliminarId}
        mensaje="La compra será eliminada. Esta acción no se puede deshacer."
        onConfirmar={handleEliminar}
        onCancelar={() => setEliminarId(null)}
        cargando={eliminando}
      />
    </Box>
  )
}
