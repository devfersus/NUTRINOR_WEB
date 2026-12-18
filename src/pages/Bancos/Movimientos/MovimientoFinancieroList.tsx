import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, IconButton, Tooltip, Chip,
} from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'

import { getMovimientosFinancieros, eliminarMovimiento } from '../api/bancosApi'
import type { MovimientoFinancieroListadoDTO } from '../api/bancosApi'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { parseFecha } from '../../../shared/utils/fechas'

function formatMoney(v: number) { return `S/ ${v.toFixed(2)}` }
function formatFecha(f: string) { return parseFecha(f).toLocaleDateString('es-PE') }

export default function MovimientoFinancieroList() {
  const [data, setData] = useState<RespuestaPaginada<MovimientoFinancieroListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getMovimientosFinancieros({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los movimientos financieros.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  const handleEliminar = async (id: number) => {
    if (!confirm('¿Eliminar este movimiento?')) return
    try {
      await eliminarMovimiento(id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar el movimiento.'))
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Movimientos Financieros"
        subtitulo="Ingresos y egresos de cuentas financieras"
        accionExtra={(
          <BotonExcel
            nombre="Movimientos financieros"
            filas={(p) => getMovimientosFinancieros({ ...p, busqueda })}
            columnas={[
              { titulo: 'Fecha', valor: (x) => x.fecha, tipo: 'fecha' },
              { titulo: 'Tipo', valor: (x) => x.esIngreso ? 'Ingreso' : 'Egreso' },
              { titulo: 'Glosa', valor: (x) => x.glosa },
              { titulo: 'Monto', valor: (x) => x.esIngreso ? x.monto : -x.monto, tipo: 'dinero' },
            ]}
          />
        )}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar movimientos..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Fecha</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Glosa</TableCell>
                <TableCell align="right">Monto</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={5} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay movimientos registrados.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((mov) => (
                  <TableRow key={mov.id} hover sx={{ opacity: mov.eliminado ? 0.5 : 1 }}>
                    <TableCell>
                      <Typography variant="body2">{formatFecha(mov.fecha)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={mov.esIngreso ? <ArrowUpwardIcon /> : <ArrowDownwardIcon />}
                        label={mov.esIngreso ? 'Ingreso' : 'Egreso'}
                        size="small"
                        color={mov.esIngreso ? 'success' : 'error'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{mov.glosa || '—'}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        color={mov.esIngreso ? 'success.main' : 'error.main'}
                      >
                        {mov.esIngreso ? '+' : '-'}{formatMoney(mov.monto)}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      {!mov.eliminado && (
                        <Tooltip title="Eliminar movimiento">
                          <IconButton size="small" color="error" onClick={() => handleEliminar(mov.id)}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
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
    </Box>
  )
}
