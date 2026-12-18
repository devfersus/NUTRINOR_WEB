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
import ProformaDetalle from './ProformaDetalle'

import { getProformas, eliminarProforma } from '../api/ventasApi'
import type { ProformaListadoDTO } from '../api/ventasApi'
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
  CONCRETADO: 'success',
  ELIMINADA: 'error',
}

const ESTADOS = ['', 'PENDIENTE', 'CONCRETADO', 'ELIMINADA']
const LABEL_ESTADOS: Record<string, string> = {
  '': 'Todas', PENDIENTE: 'Pendientes', CONCRETADO: 'Concretadas', ELIMINADA: 'Eliminadas',
}

export default function ProformaList() {
  const nombreCliente = useNombres('clientes')
  const navigate = useNavigate()
  const [data, setData] = useState<RespuestaPaginada<ProformaListadoDTO> | null>(null)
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
      const resultado = await getProformas({
        pagina, tamanoPagina: 20, busqueda,
        ...(estadoFiltro ? { estado: estadoFiltro } : {}),
      })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las proformas.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda, estadoFiltro])

  useEffect(() => { void cargar() }, [cargar])

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarProforma(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar la proforma.'))
    } finally {
      setEliminando(false)
    }
  }

  const totalProformas = data?.items.filter((p) => p.estado !== 'ELIMINADA').reduce((s, p) => s + p.total, 0) ?? 0

  return (
    <Box>
      <PageHeader
        titulo="Proformas"
        subtitulo="Cotizaciones y presupuestos a clientes"
        accionExtra={(
          <BotonExcel
            nombre="Proformas"
            filas={(p) => getProformas({ ...p, busqueda, ...(estadoFiltro ? { estado: estadoFiltro } : {}) })}
            columnas={[
              { titulo: 'N° proforma', valor: (x) => x.numeroProforma },
              { titulo: 'Fecha emisión', valor: (x) => x.fechaEmision, tipo: 'fecha' },
              { titulo: 'Vence', valor: (x) => x.fechaExpiracion, tipo: 'fecha' },
              { titulo: 'Cliente', valor: (x) => nombreCliente(x.idCliente) },
              { titulo: 'Total', valor: (x) => x.total, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => x.estado },
            ]}
          />
        )}
        labelBoton="Nueva proforma"
        onAgregar={() => navigate('/ventas/proformas/nueva')}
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
            <Typography variant="h4" fontWeight={700} color="success.main">{formatMoney(totalProformas)}</Typography>
          </Paper>
        </Box>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider" display="flex" gap={2} flexWrap="wrap" alignItems="center">
          <BuscadorTabla
            placeholder="Buscar por número de proforma..."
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
                <TableCell>N° Proforma</TableCell>
                <TableCell>Fecha emisión</TableCell>
                <TableCell>Vence</TableCell>
                <TableCell>Cliente</TableCell>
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
                      <Typography color="text.secondary">No hay proformas registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((pf) => (
                  <TableRow
                    key={pf.id} hover sx={{ cursor: 'pointer' }}
                    onClick={() => setDetalleId(pf.id)}
                  >
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace" fontWeight={500}>
                        {pf.numeroProforma}
                      </Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(pf.fechaEmision)}</Typography></TableCell>
                    <TableCell>
                      <Typography variant="body2" color={pf.fechaExpiracion ? 'text.primary' : 'text.secondary'}>
                        {pf.fechaExpiracion ? formatFecha(pf.fechaExpiracion) : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {nombreCliente(pf.idCliente)}
                        {pf.idVenta && (
                          <Typography component="span" variant="caption" color="success.main" ml={1}>
                            (Venta #{pf.idVenta})
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>{formatMoney(pf.total)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={pf.estado} size="small"
                        color={estadoColor[pf.estado] ?? 'default'} variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="Eliminar">
                        <IconButton
                          size="small" color="error"
                          onClick={() => setEliminarId(pf.id)}
                          disabled={pf.estado === 'CONCRETADO'}
                        >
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

      <ProformaDetalle id={detalleId} open={!!detalleId} onClose={() => setDetalleId(null)} />

      <ConfirmarEliminar
        open={!!eliminarId}
        mensaje="La proforma será eliminada. Esta acción no se puede deshacer."
        onConfirmar={handleEliminar}
        onCancelar={() => setEliminarId(null)}
        cargando={eliminando}
      />
    </Box>
  )
}
