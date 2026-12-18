import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, Alert, Chip,
} from '@mui/material'
import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import { getKardex } from '../api/inventarioApi'
import type { KardexListadoDTO } from '../interface/IInventario'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import { mensajeError } from '../../../shared/api/errores'
import { parseFecha } from '../../../shared/utils/fechas'
import { useNombres } from '../../../shared/hooks/useNombres'

function formatFecha(f: string) {
  return parseFecha(f).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatMoney(v: number) {
  return `S/ ${v.toFixed(2)}`
}

export default function KardexList() {
  const nombreAlmacen = useNombres('almacenes')
  const nombreProducto = useNombres('productos')
  const [data, setData] = useState<RespuestaPaginada<KardexListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getKardex({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar el kardex.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  return (
    <Box>
      <PageHeader
        titulo="Kardex"
        subtitulo="Historial de movimientos de inventario por producto"
        accionExtra={(
          <BotonExcel
            nombre="Kardex"
            filas={(p) => getKardex({ ...p, busqueda })}
            columnas={[
              { titulo: 'Fecha', valor: (x) => x.fechaHora, tipo: 'fechaHora' },
              { titulo: 'Tipo', valor: (x) => x.tipoMovimiento === 'E' ? 'Entrada' : 'Salida' },
              { titulo: 'Producto', valor: (x) => nombreProducto(x.idProducto) },
              { titulo: 'Almacén', valor: (x) => nombreAlmacen(x.idAlmacen) },
              { titulo: 'Cantidad', valor: (x) => x.cantidad },
              { titulo: 'P. compra', valor: (x) => x.precioCompra, tipo: 'dinero' },
              { titulo: 'Saldo', valor: (x) => x.saldo },
              { titulo: 'Descripción', valor: (x) => x.descripcion || x.origen },
            ]}
          />
        )}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por producto, almacén..."
            onBuscar={(t) => { setBusqueda(t); setPagina(1) }}
          />
        </Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Fecha</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Producto</TableCell>
                <TableCell>Almacén</TableCell>
                <TableCell align="right">Cantidad</TableCell>
                <TableCell align="right">P. Compra</TableCell>
                <TableCell align="right">Saldo</TableCell>
                <TableCell>Descripción</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={10} cols={8} /> : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No hay registros en el kardex.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((k) => (
                  <TableRow key={k.id} hover>
                    <TableCell><Typography variant="body2">{formatFecha(k.fechaHora)}</Typography></TableCell>
                    <TableCell>
                      <Chip
                        label={k.tipoMovimiento === 'E' ? 'Entrada' : 'Salida'}
                        size="small"
                        color={k.tipoMovimiento === 'E' ? 'success' : 'error'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell><Typography variant="body2" fontWeight={500}>{nombreProducto(k.idProducto)}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{nombreAlmacen(k.idAlmacen)}</Typography></TableCell>
                    <TableCell align="right"><Typography variant="body2">{k.cantidad}</Typography></TableCell>
                    <TableCell align="right"><Typography variant="body2">{formatMoney(k.precioCompra)}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>{Number(k.saldo).toLocaleString('es-PE', { maximumFractionDigits: 4 })}</Typography>
                    </TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{k.descripcion || k.origen || '—'}</Typography></TableCell>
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
