import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, Chip, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, CircularProgress, MenuItem, Stack,
} from '@mui/material'
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'

import PageHeader from '../../shared/components/PageHeader'
import BotonExcel from '../../shared/components/BotonExcel'
import BuscadorTabla from '../../shared/components/BuscadorTabla'
import ListSkeleton from '../../shared/components/ListSkeleton'
import PaginacionTabla from '../../shared/components/PaginacionTabla'

import { getCajas, cerrarCaja, abrirCaja, getEfectivoCaja } from './api/cajaApi'
import { getCuentasActivas, type CuentaFinancieraListadoDTO } from '../Bancos/api/bancosApi'
import { useNombres } from '../../shared/hooks/useNombres'
import type { CajaListadoDTO } from './api/cajaApi'
import type { RespuestaPaginada } from '../../shared/types/pagination'
import { mensajeError } from '../../shared/api/errores'
import { parseFecha } from '../../shared/utils/fechas'

function formatMoney(v: number) { return `S/ ${v.toFixed(2)}` }
function formatFecha(f: string | null) {
  if (!f) return '—'
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function CajaList() {
  const [data, setData] = useState<RespuestaPaginada<CajaListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const [cerrarOpen, setCerrarOpen] = useState(false)
  const [cerrarId, setCerrarId] = useState<number>(0)
  const [cerrarMonto, setCerrarMonto] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [montoSistema, setMontoSistema] = useState<number | null>(null)
  const [cerrarObs, setCerrarObs] = useState('')
  const [aviso, setAviso] = useState<string | null>(null)

  const [abrirOpen, setAbrirOpen] = useState(false)
  const [abrirMonto, setAbrirMonto] = useState('')
  const [abrirCuenta, setAbrirCuenta] = useState<number | ''>('')
  const [cuentas, setCuentas] = useState<CuentaFinancieraListadoDTO[]>([])
  const nombreEmpleado = useNombres('empleados')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getCajas({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar los registros de caja.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  function handleAbrir() {
    setAbrirMonto('')
    setAbrirCuenta('')
    setAbrirOpen(true)
    getCuentasActivas()
      .then((c) => {
        setCuentas(c)
        const general = c.find((x) => x.nombre.toUpperCase() === 'CAJA GENERAL')
        if (general) setAbrirCuenta(general.id)
      })
      .catch((e) => setError(mensajeError(e, 'No se pudieron cargar las cuentas.')))
  }

  async function handleAbrirConfirmar() {
    setGuardando(true)
    try {
      await abrirCaja({
        idCuenta: abrirCuenta === '' ? null : abrirCuenta,
        montoInicial: abrirMonto.trim() === '' ? null : Number(abrirMonto),
      })
      setAbrirOpen(false)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo abrir la caja.'))
      setAbrirOpen(false)
    } finally {
      setGuardando(false)
    }
  }

  function handleCerrar(id: number) {
    setCerrarId(id)
    setCerrarMonto('')
    setCerrarObs('')
    setMontoSistema(null)
    setCerrarOpen(true)
    getEfectivoCaja(id).then(setMontoSistema).catch(() => setMontoSistema(null))
  }

  async function handleCerrarConfirmar() {
    if (cerrarMonto.trim() === '' || Number(cerrarMonto) < 0) {
      setError('Ingrese el monto contado (0 o más).')
      return
    }
    setGuardando(true)
    try {
      const diferencia = await cerrarCaja(cerrarId, Number(cerrarMonto), cerrarObs)
      setCerrarOpen(false)
      setAviso(diferencia === 0
        ? `Caja ${cerrarId} cerrada sin diferencias.`
        : `Caja ${cerrarId} cerrada con ${diferencia > 0 ? 'sobrante' : 'faltante'} de ${formatMoney(Math.abs(diferencia))}.`)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cerrar la caja.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Caja"
        subtitulo="Control de apertura y cierre de cajas"
        accionExtra={(
          <BotonExcel
            nombre="Caja"
            filas={(p) => getCajas({ ...p, busqueda })}
            columnas={[
              { titulo: 'N° caja', valor: (x) => x.idCaja },
              { titulo: 'Cajero', valor: (x) => x.idEmpleado ? nombreEmpleado(x.idEmpleado) : `Usuario ${x.idUsuario}` },
              { titulo: 'Apertura', valor: (x) => x.fechaApertura, tipo: 'fechaHora' },
              { titulo: 'Cierre', valor: (x) => x.fechaCierre, tipo: 'fechaHora' },
              { titulo: 'Monto inicial', valor: (x) => x.montoInicial, tipo: 'dinero' },
              { titulo: 'Monto según sistema', valor: (x) => x.montoSistema, tipo: 'dinero' },
              { titulo: 'Monto contado', valor: (x) => x.montoContado, tipo: 'dinero' },
              { titulo: 'Diferencia', valor: (x) => x.diferencia, tipo: 'dinero' },
              { titulo: 'Estado', valor: (x) => x.estado },
            ]}
          />
        )}
        labelBoton="Abrir caja"
        onAgregar={handleAbrir}
      />
      {aviso && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setAviso(null)}>{aviso}</Alert>}

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por cajero, número..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>N° Caja</TableCell>
                <TableCell>Cajero</TableCell>
                <TableCell>Apertura</TableCell>
                <TableCell>Cierre</TableCell>
                <TableCell align="right">M. Inicial</TableCell>
                <TableCell align="right">M. Final</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={8} cols={8} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay registros de caja.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((caja) => (
                  <TableRow key={caja.idCaja} hover>
                    <TableCell><Typography variant="body2" fontFamily="monospace">{caja.idCaja}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={500}>{caja.idEmpleado ? nombreEmpleado(caja.idEmpleado) : `Usuario ${caja.idUsuario}`}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(caja.fechaApertura)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{formatFecha(caja.fechaCierre)}</Typography></TableCell>
                    <TableCell align="right"><Typography variant="body2">{formatMoney(caja.montoInicial)}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>
                        {caja.montoContado != null ? formatMoney(caja.montoContado) : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={caja.estado}
                        size="small"
                        color={caja.estado === 'ABIERTA' ? 'success' : 'default'}
                        variant="outlined"
                        icon={caja.estado === 'ABIERTA' ? <LockOpenOutlinedIcon /> : <LockOutlinedIcon />}
                      />
                    </TableCell>
                    <TableCell align="center">
                      {caja.estado === 'ABIERTA' && (
                        <Tooltip title="Cerrar caja">
                          <IconButton size="small" color="warning" onClick={() => handleCerrar(caja.idCaja)}>
                            <LockOutlinedIcon fontSize="small" />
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

      {/* ─── DIALOG CERRAR CAJA ──────────────────────────────── */}
      <Dialog open={cerrarOpen} onClose={() => setCerrarOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Cerrar caja</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2">
              Efectivo según el sistema: <b>{montoSistema == null ? 'calculando…' : formatMoney(montoSistema)}</b>
            </Typography>
            <TextField
              label="Monto contado"
              type="number"
              fullWidth
              value={cerrarMonto}
              onChange={(e) => setCerrarMonto(e.target.value)}
              inputProps={{ min: 0, step: 0.01 }}
              helperText={montoSistema != null && cerrarMonto !== ''
                ? `Diferencia: ${formatMoney(Number(cerrarMonto) - montoSistema)}`
                : 'Ingrese el monto físico contado en caja'}
            />
            <TextField label="Observación (opcional)" fullWidth value={cerrarObs} onChange={(e) => setCerrarObs(e.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setCerrarOpen(false)} variant="outlined" disabled={guardando}>Cancelar</Button>
          <Button onClick={handleCerrarConfirmar} variant="contained" color="warning" disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : 'Cerrar caja'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ─── DIALOG ABRIR CAJA ───────────────────────────────── */}
      <Dialog open={abrirOpen} onClose={() => setAbrirOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Abrir caja</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              label="Monto inicial"
              type="number"
              fullWidth
              value={abrirMonto}
              onChange={(e) => setAbrirMonto(e.target.value)}
              inputProps={{ min: 0, step: 0.01 }}
              helperText="Vacío = lo que se contó al cerrar tu última caja"
            />
            <TextField select label="Cuenta para depositar al cerrar" fullWidth value={abrirCuenta}
              onChange={(e) => setAbrirCuenta(e.target.value === '' ? '' : Number(e.target.value))}>
              {cuentas.map((c) => <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>)}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setAbrirOpen(false)} variant="outlined" disabled={guardando}>Cancelar</Button>
          <Button onClick={handleAbrirConfirmar} variant="contained" disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : 'Abrir caja'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
