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
import CreditoCompraDetalle from './CreditoCompraDetalle'

import { getCreditos, eliminarCredito } from '../api/comprasApi'
import type { CreditoCompraListadoDTO } from '../api/comprasApi'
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
  PAGADO: 'success',
  VENCIDO: 'error',
  ANULADO: 'default',
}

const ESTADOS = ['', 'PENDIENTE', 'VENCIDO', 'PAGADO']
const LABEL_ESTADOS: Record<string, string> = {
  '': 'Todos', PENDIENTE: 'Pendientes', VENCIDO: 'Vencidos', PAGADO: 'Pagados',
}

export default function CreditoCompraList() {
  const nombreProveedor = useNombres('proveedores')
  const navigate = useNavigate()
  const [data, setData] = useState<RespuestaPaginada<CreditoCompraListadoDTO> | null>(null)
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
      const resultado = await getCreditos({
        pagina, tamanoPagina: 20, busqueda,
        ...(estadoFiltro ? { estado: estadoFiltro } : {}),
      })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los créditos de compra.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda, estadoFiltro])

  useEffect(() => { void cargar() }, [cargar])

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarCredito(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar el crédito.'))
    } finally {
      setEliminando(false)
    }
  }

  const totalSaldo = data?.items.filter((c) => c.estado !== 'ELIMINADO').reduce((sum, c) => sum + (c.monto - c.montoPagado), 0) ?? 0

  return (
    <Box>
      <PageHeader
        titulo="Créditos de compra"
        subtitulo="Gestión de letras y créditos a proveedores"
        accionExtra={(
          <BotonExcel
            nombre="Créditos de compra"
            filas={(p) => getCreditos({ ...p, busqueda, ...(estadoFiltro ? { estado: estadoFiltro } : {}) })}
            columnas={[
              { titulo: 'Asignado a', valor: (x) => x.asignarA === 'PROVEEDOR' ? nombreProveedor(x.idProveedor) : `Entidad Fin. #${x.idEntidadFinanciera}` },
              { titulo: 'Fecha emisión', valor: (x) => x.fechaEmision, tipo: 'fecha' },
              { titulo: 'Modo pago', valor: (x) => x.modoPago },
              { titulo: 'Tipo letra', valor: (x) => x.tipoLetra },
              { titulo: 'N° letras', valor: (x) => x.numeroLetras },
              { titulo: 'Monto', valor: (x) => x.monto, tipo: 'dinero' },
              { titulo: 'Pagado', valor: (x) => x.montoPagado, tipo: 'dinero' },
              { titulo: 'Saldo', valor: (x) => x.monto - x.montoPagado, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => x.estado },
            ]}
          />
        )}
        labelBoton="Nuevo crédito"
        onAgregar={() => navigate('/compras/creditos/nueva')}
      />

      {data && totalSaldo > 0 && (
        <Box display="flex" gap={2} mb={3} flexWrap="wrap">
          <Paper sx={{ p: 2, minWidth: 200 }}>
            <Typography variant="caption" color="text.secondary" textTransform="uppercase" fontWeight={600}>
              Saldo total pendiente
            </Typography>
            <Typography variant="h4" fontWeight={700} color="error.main">{formatMoney(totalSaldo)}</Typography>
          </Paper>
        </Box>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider" display="flex" gap={2} flexWrap="wrap" alignItems="center">
          <BuscadorTabla
            placeholder="Buscar créditos..."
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
                <TableCell>Asignado a</TableCell>
                <TableCell>Fecha emisión</TableCell>
                <TableCell>Modo pago</TableCell>
                <TableCell>Tipo letra</TableCell>
                <TableCell align="right">N° letras</TableCell>
                <TableCell align="right">Monto</TableCell>
                <TableCell align="right">Pagado</TableCell>
                <TableCell align="right">Saldo</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={10} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay créditos registrados.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((credito) => {
                  const saldo = credito.monto - credito.montoPagado
                  return (
                    <TableRow
                      key={credito.id} hover sx={{ cursor: 'pointer' }}
                      onClick={() => setDetalleId(credito.id)}
                    >
                      <TableCell>
                        <Typography variant="body2" fontWeight={500}>
                          {credito.asignarA === 'PROVEEDOR'
                            ? nombreProveedor(credito.idProveedor)
                            : `Entidad Fin. #${credito.idEntidadFinanciera}`}
                        </Typography>
                      </TableCell>
                      <TableCell><Typography variant="body2">{formatFecha(credito.fechaEmision)}</Typography></TableCell>
                      <TableCell><Typography variant="body2">{credito.modoPago}</Typography></TableCell>
                      <TableCell><Typography variant="body2">{credito.tipoLetra}</Typography></TableCell>
                      <TableCell align="right">
                        <Typography variant="body2">{credito.numeroLetras}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight={600}>{formatMoney(credito.monto)}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color="success.main">{formatMoney(credito.montoPagado)}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color={saldo > 0 ? 'error.main' : 'text.secondary'} fontWeight={saldo > 0 ? 600 : 400}>
                          {saldo > 0 ? formatMoney(saldo) : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={credito.estado}
                          size="small"
                          color={estadoColor[credito.estado] ?? 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="Eliminar">
                          <IconButton size="small" color="error" onClick={() => setEliminarId(credito.id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            )}
          </Table>
        </TableContainer>

        {data && (
          <PaginacionTabla total={data.total} pagina={pagina} tamanoPagina={data.tamanoPagina}
            totalPaginas={data.totalPaginas} onChange={setPagina} />
        )}
      </Paper>

      <CreditoCompraDetalle id={detalleId} open={!!detalleId} onClose={() => setDetalleId(null)} onCambio={() => void cargar()} />

      <ConfirmarEliminar
        open={!!eliminarId}
        mensaje="El crédito será eliminado. Esta acción no se puede deshacer."
        onConfirmar={handleEliminar}
        onCancelar={() => setEliminarId(null)}
        cargando={eliminando}
      />
    </Box>
  )
}
