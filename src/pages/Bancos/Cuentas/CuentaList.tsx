import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, IconButton, Tooltip,
} from '@mui/material'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import BlockIcon from '@mui/icons-material/Block'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import { textoActivo } from '../../../shared/utils/excel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import EstadoChip from '../../../shared/components/EstadoChip'
import CuentaForm from './CuentaForm'

import { getCuentas, desactivarCuenta } from '../api/bancosApi'
import type { CuentaFinancieraListadoDTO } from '../api/bancosApi'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'

function formatMoney(v: number) { return `S/ ${v.toFixed(2)}` }

export default function CuentaList() {
  const [data, setData] = useState<RespuestaPaginada<CuentaFinancieraListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [formOpen,    setFormOpen]    = useState(false)
  const [cuentaEditar, setCuentaEditar] = useState<CuentaFinancieraListadoDTO | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getCuentas({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar las cuentas financieras.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  const totalSaldo = data?.items.reduce((s, c) => s + c.saldoActual, 0) ?? 0

  const handleNueva = () => { setCuentaEditar(null); setFormOpen(true) }
  const handleEditar = (c: CuentaFinancieraListadoDTO) => { setCuentaEditar(c); setFormOpen(true) }

  return (
    <Box>
      <PageHeader
        titulo="Cuentas Financieras"
        subtitulo="Efectivo, cuentas bancarias y billeteras digitales"
        accionExtra={(
          <BotonExcel
            nombre="Cuentas financieras"
            filas={(p) => getCuentas({ ...p, busqueda })}
            columnas={[
              { titulo: 'Nombre', valor: (x) => x.nombre },
              { titulo: 'N° cuenta', valor: (x) => x.numeroCuenta },
              { titulo: 'Saldo actual', valor: (x) => x.saldoActual, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        )}
        labelBoton="Nueva cuenta"
        onAgregar={handleNueva}
      />

      {data && (
        <Box mb={3}>
          <Paper sx={{ p: 2, display: 'inline-flex', flexDirection: 'column', minWidth: 220 }}>
            <Typography variant="caption" color="text.secondary" textTransform="uppercase" fontWeight={600}>
              Saldo total
            </Typography>
            <Typography variant="h4" fontWeight={700} color="primary.main">
              {formatMoney(totalSaldo)}
            </Typography>
          </Paper>
        </Box>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por cuenta, banco..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>N° Cuenta</TableCell>
                <TableCell align="right">Saldo Actual</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={5} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay cuentas registradas.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((cuenta) => (
                  <TableRow key={cuenta.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={500}>{cuenta.nombre}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontFamily="monospace">{cuenta.numeroCuenta || '—'}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600} color={cuenta.saldoActual >= 0 ? 'success.main' : 'error.main'}>
                        {formatMoney(cuenta.saldoActual)}
                      </Typography>
                    </TableCell>
                    <TableCell><EstadoChip activo={cuenta.activo} /></TableCell>
                    <TableCell align="center">
                      <Tooltip title="Editar">
                        <IconButton size="small" onClick={() => handleEditar(cuenta)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {cuenta.activo && (
                        <Tooltip title="Desactivar cuenta">
                          <IconButton size="small" color="error" onClick={async () => {
                            await desactivarCuenta(cuenta.id)
                            void cargar()
                          }}>
                            <BlockIcon fontSize="small" />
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

      <CuentaForm
        open={formOpen}
        cuenta={cuentaEditar}
        onClose={() => setFormOpen(false)}
        onGuardado={() => { setFormOpen(false); void cargar() }}
      />
    </Box>
  )
}
