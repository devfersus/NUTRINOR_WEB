import { useEffect, useState, type ReactNode } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Typography, Alert, Chip, IconButton, Tooltip, ToggleButtonGroup, ToggleButton,
  TextField, Button, Tabs, Tab,
} from '@mui/material'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'

import PageHeader from '../../shared/components/PageHeader'
import { BotonLibroExcel } from '../../shared/components/BotonExcel'
import ListSkeleton from '../../shared/components/ListSkeleton'
import { mensajeError } from '../../shared/api/errores'
import { fechaISO, hoyISO, parseFecha, sumarDiasISO } from '../../shared/utils/fechas'
import { crearHoja, type HojaExcel } from '../../shared/utils/excel'
import { getReporteVentas, type Periodo, type ReporteVentasDTO } from './api/reportesApi'

const PERIODOS: { valor: Periodo; label: string }[] = [
  { valor: 'diario', label: 'Diario' },
  { valor: 'semanal', label: 'Semanal' },
  { valor: 'mensual', label: 'Mensual' },
]

const dinero = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const numero = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 3 })

function formatMoney(v: number) {
  return `${v < 0 ? '-' : ''}S/ ${dinero.format(Math.abs(v))}`
}

function formatFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatFechaHora(f: string) {
  return new Date(f).toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

/** Mueve la fecha un periodo atrás o adelante. En mensual va al día 1 para no saltarse meses cortos. */
function moverPeriodo(fecha: string, periodo: Periodo, paso: 1 | -1): string {
  if (periodo === 'diario') return sumarDiasISO(paso, fecha)
  if (periodo === 'semanal') return sumarDiasISO(7 * paso, fecha)
  const d = parseFecha(fecha)
  return fechaISO(new Date(d.getFullYear(), d.getMonth() + paso, 1))
}

function tituloPeriodo(r: ReporteVentasDTO): string {
  if (r.periodo === 'diario') {
    return parseFecha(r.desde).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  }
  if (r.periodo === 'mensual') {
    return parseFecha(r.desde).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })
  }
  return `Semana del ${formatFecha(r.desde)} al ${formatFecha(r.hasta)}`
}

/** Todo el reporte del periodo: el resumen y una hoja por pestaña. */
function hojasReporte(d: ReporteVentasDTO): HojaExcel[] {
  const r = d.resumen
  return [
    {
      nombre: 'Resumen',
      titulos: ['Concepto', 'Cantidad', 'Monto'],
      tipos: [undefined, undefined, 'dinero'],
      filas: [
        [`Periodo: ${tituloPeriodo(d)}`],
        ['Ventas emitidas', r.cantidadVentas, r.totalVentas],
        ['Venta sin IGV', null, r.ventaNeta],
        ['Costo', null, r.costo],
        ['Ganancia', null, r.ganancia],
        ['Pérdidas', null, r.totalPerdidas],
        ['Ventas eliminadas', r.cantidadEliminadas, r.totalEliminadas],
      ],
    },
    crearHoja('Por vendedor', [
      { titulo: 'Vendedor', valor: (v) => v.vendedor },
      { titulo: 'N° ventas', valor: (v) => v.cantidadVentas },
      { titulo: 'Total vendido', valor: (v) => v.total, tipo: 'dinero' },
      { titulo: 'Venta sin IGV', valor: (v) => v.ventaNeta, tipo: 'dinero' },
      { titulo: 'Costo', valor: (v) => v.costo, tipo: 'dinero' },
      { titulo: 'Ganancia', valor: (v) => v.ganancia, tipo: 'dinero' },
    ], d.porVendedor),
    crearHoja('Por producto', [
      { titulo: 'Producto', valor: (p) => p.producto },
      { titulo: 'Cantidad', valor: (p) => p.cantidad },
      { titulo: 'Unidad', valor: (p) => p.unidad },
      { titulo: 'Total vendido', valor: (p) => p.total, tipo: 'dinero' },
      { titulo: 'Venta sin IGV', valor: (p) => p.ventaNeta, tipo: 'dinero' },
      { titulo: 'Costo', valor: (p) => p.costo, tipo: 'dinero' },
      { titulo: 'Ganancia', valor: (p) => p.ganancia, tipo: 'dinero' },
    ], d.porProducto),
    crearHoja('Pérdidas', [
      { titulo: 'Fecha', valor: (p) => p.fecha, tipo: 'fecha' },
      { titulo: 'Motivo', valor: (p) => p.motivo },
      { titulo: 'Producto', valor: (p) => p.producto },
      { titulo: 'Almacén', valor: (p) => p.almacen },
      { titulo: 'Documento', valor: (p) => p.documento },
      { titulo: 'Cantidad', valor: (p) => p.cantidad },
      { titulo: 'Unidad', valor: (p) => p.unidad },
      { titulo: 'Costo perdido', valor: (p) => p.costo, tipo: 'dinero' },
    ], d.perdidas),
    crearHoja('Ventas eliminadas', [
      { titulo: 'Comprobante', valor: (e) => e.numeroComprobante },
      { titulo: 'Emisión', valor: (e) => e.fechaEmision, tipo: 'fecha' },
      { titulo: 'Eliminada', valor: (e) => e.fechaEliminacion, tipo: 'fechaHora' },
      { titulo: 'Cliente', valor: (e) => e.cliente },
      { titulo: 'Vendedor', valor: (e) => e.vendedor },
      { titulo: 'Estado previo', valor: (e) => (e.estabaEmitida ? 'Emitida' : 'Sin emitir') },
      { titulo: 'Total', valor: (e) => e.total, tipo: 'dinero' },
    ], d.eliminadas),
  ]
}

interface Columna<T> {
  titulo: string
  valor: (fila: T) => ReactNode
  derecha?: boolean
  /** Contenido de la fila de totales. */
  total?: ReactNode
}

function Ganancia({ valor }: { valor: number }) {
  return (
    <Typography component="span" variant="body2" fontWeight={600} color={valor < 0 ? 'error.main' : 'success.main'}>
      {formatMoney(valor)}
    </Typography>
  )
}

function TablaReporte<T>({ columnas, filas, clave, vacio, cargando }: {
  columnas: Columna<T>[]
  filas: T[]
  clave: (fila: T, i: number) => string | number
  vacio: string
  cargando: boolean
}) {
  return (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow>
            {columnas.map((c) => (
              <TableCell key={c.titulo} align={c.derecha ? 'right' : 'left'}>{c.titulo}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        {cargando ? <ListSkeleton rows={5} cols={columnas.length} /> : (
          <TableBody>
            {filas.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnas.length} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary">{vacio}</Typography>
                </TableCell>
              </TableRow>
            )}
            {filas.map((f, i) => (
              <TableRow key={clave(f, i)} hover>
                {columnas.map((c) => (
                  <TableCell key={c.titulo} align={c.derecha ? 'right' : 'left'}>{c.valor(f)}</TableCell>
                ))}
              </TableRow>
            ))}
            {filas.length > 0 && (
              <TableRow sx={{ '& td': { fontWeight: 700, bgcolor: 'background.default' } }}>
                {columnas.map((c, i) => (
                  <TableCell key={c.titulo} align={c.derecha ? 'right' : 'left'}>{i === 0 ? 'Total' : c.total}</TableCell>
                ))}
              </TableRow>
            )}
          </TableBody>
        )}
      </Table>
    </TableContainer>
  )
}

function Tarjeta({ titulo, valor, detalle, color }: { titulo: string; valor: string; detalle: string; color: string }) {
  return (
    <Paper sx={{ p: 2, flex: '1 1 200px' }}>
      <Typography variant="caption" color="text.secondary" textTransform="uppercase" fontWeight={600}>{titulo}</Typography>
      <Typography variant="h5" fontWeight={700} color={color}>{valor}</Typography>
      <Typography variant="caption" color="text.secondary">{detalle}</Typography>
    </Paper>
  )
}

export default function ReportesPage() {
  const [periodo, setPeriodo] = useState<Periodo>('diario')
  const [fecha, setFecha] = useState(hoyISO)
  const [tab, setTab] = useState(0)
  const [data, setData] = useState<ReporteVentasDTO | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true   // si se cambia de periodo rápido, solo vale la última respuesta
    setCargando(true)
    setError(null)
    getReporteVentas(periodo, fecha)
      .then((r) => { if (vivo) setData(r) })
      .catch((e) => {
        if (!vivo) return
        setData(null)
        setError(mensajeError(e, 'No se pudo cargar el reporte.'))
      })
      .finally(() => { if (vivo) setCargando(false) })
    return () => { vivo = false }
  }, [periodo, fecha])

  const r = data?.resumen
  const totalesVenta = [
    { titulo: 'Total vendido', derecha: true, total: r && formatMoney(r.totalVentas), campo: 'total' },
    { titulo: 'Venta sin IGV', derecha: true, total: r && formatMoney(r.ventaNeta), campo: 'ventaNeta' },
    { titulo: 'Costo', derecha: true, total: r && formatMoney(r.costo), campo: 'costo' },
  ] as const

  return (
    <Box>
      <PageHeader
        titulo="Reportes"
        subtitulo="Ventas, ganancias, pérdidas y ventas eliminadas"
        accionExtra={(
          <BotonLibroExcel
            nombre={`Reporte ${periodo}${data ? ` del ${data.desde.slice(0, 10)}` : ''}`}
            hojas={() => (data ? hojasReporte(data) : [])}
            disabled={!data || cargando}
          />
        )}
      />

      <Paper sx={{ p: 2, mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <ToggleButtonGroup
          size="small" exclusive value={periodo}
          onChange={(_, v: Periodo | null) => { if (v) setPeriodo(v) }}
        >
          {PERIODOS.map((p) => (
            <ToggleButton key={p.valor} value={p.valor} sx={{ px: 2, textTransform: 'none' }}>{p.label}</ToggleButton>
          ))}
        </ToggleButtonGroup>

        <Box display="flex" alignItems="center">
          <Tooltip title="Periodo anterior">
            <IconButton aria-label="Periodo anterior" onClick={() => setFecha((f) => moverPeriodo(f, periodo, -1))}>
              <ChevronLeftIcon />
            </IconButton>
          </Tooltip>
          <TextField
            type="date" size="small" label="Fecha" value={fecha}
            onChange={(e) => { if (e.target.value) setFecha(e.target.value) }}
            InputLabelProps={{ shrink: true }}
          />
          <Tooltip title="Periodo siguiente">
            <IconButton aria-label="Periodo siguiente" onClick={() => setFecha((f) => moverPeriodo(f, periodo, 1))}>
              <ChevronRightIcon />
            </IconButton>
          </Tooltip>
          <Button size="small" onClick={() => setFecha(hoyISO())}>Hoy</Button>
        </Box>

        {data && (
          <Typography fontWeight={600} sx={{ '&::first-letter': { textTransform: 'uppercase' } }}>
            {tituloPeriodo(data)}
          </Typography>
        )}
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {r && (
        <Box display="flex" gap={2} mb={3} flexWrap="wrap">
          <Tarjeta titulo="Ventas" valor={formatMoney(r.totalVentas)} color="primary.main"
            detalle={`${r.cantidadVentas} ${r.cantidadVentas === 1 ? 'venta emitida' : 'ventas emitidas'}`} />
          <Tarjeta titulo="Ganancia" valor={formatMoney(r.ganancia)} color={r.ganancia < 0 ? 'error.main' : 'success.main'}
            detalle="Venta sin IGV menos costo" />
          <Tarjeta titulo="Pérdidas" valor={formatMoney(r.totalPerdidas)} color="error.main"
            detalle="Mermas, vencidos y faltantes, al costo" />
          <Tarjeta titulo="Ventas eliminadas" valor={formatMoney(r.totalEliminadas)} color="text.primary"
            detalle={`${r.cantidadEliminadas} ${r.cantidadEliminadas === 1 ? 'eliminada' : 'eliminadas'} en el periodo`} />
        </Box>
      )}

      <Paper>
        <Tabs
          value={tab} onChange={(_, v: number) => setTab(v)} variant="scrollable" scrollButtons="auto"
          sx={{ borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { textTransform: 'none' } }}
        >
          <Tab label="Por vendedor" />
          <Tab label="Por producto" />
          <Tab label="Pérdidas" />
          <Tab label="Ventas eliminadas" />
        </Tabs>

        {tab === 0 && (
          <TablaReporte
            cargando={cargando} filas={data?.porVendedor ?? []} clave={(_, i) => i}
            vacio="No hay ventas emitidas en este periodo."
            columnas={[
              { titulo: 'Vendedor', valor: (v) => v.vendedor },
              { titulo: 'N° ventas', derecha: true, valor: (v) => v.cantidadVentas, total: r?.cantidadVentas },
              ...totalesVenta.map((c) => ({ ...c, valor: (v: ReporteVentasDTO['porVendedor'][number]) => formatMoney(v[c.campo]) })),
              { titulo: 'Ganancia', derecha: true, valor: (v) => <Ganancia valor={v.ganancia} />, total: r && <Ganancia valor={r.ganancia} /> },
            ]}
          />
        )}

        {tab === 1 && (
          <TablaReporte
            cargando={cargando} filas={data?.porProducto ?? []} clave={(p) => p.idProducto}
            vacio="No hay productos vendidos en este periodo."
            columnas={[
              { titulo: 'Producto', valor: (p) => p.producto },
              { titulo: 'Cantidad', derecha: true, valor: (p) => `${numero.format(p.cantidad)} ${p.unidad}` },
              ...totalesVenta.map((c) => ({ ...c, valor: (p: ReporteVentasDTO['porProducto'][number]) => formatMoney(p[c.campo]) })),
              { titulo: 'Ganancia', derecha: true, valor: (p) => <Ganancia valor={p.ganancia} />, total: r && <Ganancia valor={r.ganancia} /> },
            ]}
          />
        )}

        {tab === 2 && (
          <TablaReporte
            cargando={cargando} filas={data?.perdidas ?? []} clave={(_, i) => i}
            vacio="No hay pérdidas registradas en este periodo."
            columnas={[
              { titulo: 'Fecha', valor: (p) => formatFecha(p.fecha) },
              { titulo: 'Motivo', valor: (p) => p.motivo },
              { titulo: 'Producto', valor: (p) => p.producto },
              { titulo: 'Almacén', valor: (p) => p.almacen },
              { titulo: 'Documento', valor: (p) => p.documento },
              { titulo: 'Cantidad', derecha: true, valor: (p) => `${numero.format(p.cantidad)} ${p.unidad}` },
              { titulo: 'Costo perdido', derecha: true, valor: (p) => formatMoney(p.costo), total: r && formatMoney(r.totalPerdidas) },
            ]}
          />
        )}

        {tab === 3 && (
          <TablaReporte
            cargando={cargando} filas={data?.eliminadas ?? []} clave={(e) => e.id}
            vacio="No se eliminaron ventas en este periodo."
            columnas={[
              { titulo: 'Comprobante', valor: (e) => e.numeroComprobante },
              { titulo: 'Emisión', valor: (e) => formatFecha(e.fechaEmision) },
              { titulo: 'Eliminada', valor: (e) => formatFechaHora(e.fechaEliminacion) },
              { titulo: 'Cliente', valor: (e) => e.cliente },
              { titulo: 'Vendedor', valor: (e) => e.vendedor },
              {
                titulo: 'Estado previo',
                valor: (e) => (
                  <Chip size="small" variant="outlined" color={e.estabaEmitida ? 'warning' : 'default'}
                    label={e.estabaEmitida ? 'Emitida' : 'Sin emitir'} />
                ),
              },
              { titulo: 'Total', derecha: true, valor: (e) => formatMoney(e.total), total: r && formatMoney(r.totalEliminadas) },
            ]}
          />
        )}
      </Paper>
    </Box>
  )
}
