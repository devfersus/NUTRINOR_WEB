import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Paper, Typography, TextField, Button, MenuItem, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Autocomplete, Alert, CircularProgress,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

import PageHeader from '../../../shared/components/PageHeader'
import { crearCredito } from '../api/comprasApi'
import type { RegistrarCreditoCompraDTO, RegistrarLetraCreditoDTO } from '../api/comprasApi'
import { getProveedoresActivos } from '../../Contactos/api/contactosApi'
import type { ProveedorListadoDTO } from '../../Contactos/interface/IContacto'
import { fechaISO, hoyISO } from '../../../shared/utils/fechas'

const hoy = hoyISO()

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setMonth(d.getMonth() + months)
  return fechaISO(d)
}

function generarLetras(monto: number, num: number, fechaBase: string): RegistrarLetraCreditoDTO[] {
  if (num <= 0 || monto <= 0) return []
  const base = Math.round((monto / num) * 100) / 100
  return Array.from({ length: num }, (_, i) => ({
    numeroLetra: i + 1,
    fechaEmision: fechaBase,
    fechaLimite: addMonths(fechaBase, i + 1),
    importe: i === num - 1 ? Math.round((monto - base * (num - 1)) * 100) / 100 : base,
  }))
}

const MODOS_PAGO = ['SEMANAL', 'QUINCENAL', 'MENSUAL']
const TIPOS_LETRA = ['LETRA', 'FACTURA']

export default function CreditoCompraForm() {
  const navigate = useNavigate()

  const [proveedores, setProveedores] = useState<ProveedorListadoDTO[]>([])

  const [asignarA, setAsignarA] = useState<'PROVEEDOR' | 'ENTIDAD'>('PROVEEDOR')
  const [proveedorSel, setProveedorSel] = useState<ProveedorListadoDTO | null>(null)
  const [idEntidadFinanciera, setIdEntidadFinanciera] = useState('')
  const [monto, setMonto] = useState('')
  const [fechaEmision, setFechaEmision] = useState(hoy)
  const [modoPago, setModoPago] = useState('MENSUAL')
  const [tipoLetra, setTipoLetra] = useState('LETRA')
  const [numeroLetras, setNumeroLetras] = useState(1)
  const [letras, setLetras] = useState<RegistrarLetraCreditoDTO[]>([])

  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getProveedoresActivos().then(setProveedores).catch(() => {})
  }, [])

  // Auto-generate letters when inputs change
  useMemo(() => {
    const montoNum = parseFloat(monto) || 0
    setLetras(generarLetras(montoNum, numeroLetras, fechaEmision))
  }, [monto, numeroLetras, fechaEmision])

  function actualizarLetra(idx: number, campo: keyof RegistrarLetraCreditoDTO, valor: unknown) {
    setLetras((prev) => prev.map((l, i) => i === idx ? { ...l, [campo]: valor } : l))
  }

  const totalLetras = letras.reduce((s, l) => s + l.importe, 0)
  const montoNum = parseFloat(monto) || 0

  async function handleGuardar() {
    if (asignarA === 'PROVEEDOR' && !proveedorSel) {
      setError('Selecciona un proveedor.'); return
    }
    if (asignarA === 'ENTIDAD' && !idEntidadFinanciera) {
      setError('Ingresa el ID de la entidad financiera.'); return
    }
    if (!montoNum || montoNum <= 0) {
      setError('El monto debe ser mayor a 0.'); return
    }
    if (numeroLetras > 0 && letras.some((l) => !l.fechaLimite)) {
      setError('Verifica las fechas de las letras.'); return
    }

    setGuardando(true)
    setError(null)
    try {
      const dto: RegistrarCreditoCompraDTO = {
        asignarA,
        idProveedor: asignarA === 'PROVEEDOR' ? proveedorSel!.id : null,
        idEntidadFinanciera: asignarA === 'ENTIDAD' ? parseInt(idEntidadFinanciera) : null,
        sinComprobante: true,
        monto: montoNum,
        idMoneda: 1,
        tipoCambio: 1,
        fechaEmision,
        modoPago,
        tipoLetra,
        numeroLetras,
        idComprobantes: [],
        letras,
      }

      await crearCredito(dto)
      navigate('/compras/creditos')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? 'No se pudo registrar el crédito. Verifique los datos.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Nuevo crédito de compra"
        subtitulo="Registre un crédito o letra a proveedor o entidad financiera"
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="subtitle1" fontWeight={700} mb={2}>Datos del Crédito</Typography>
        <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }} gap={2}>
          <TextField
            select label="Asignar a *" size="small" value={asignarA}
            onChange={(e) => setAsignarA(e.target.value as 'PROVEEDOR' | 'ENTIDAD')}
          >
            <MenuItem value="PROVEEDOR">Proveedor</MenuItem>
            <MenuItem value="ENTIDAD">Entidad Financiera</MenuItem>
          </TextField>

          {asignarA === 'PROVEEDOR' ? (
            <Autocomplete
              options={proveedores}
              getOptionLabel={(p) => p.razonSocial}
              value={proveedorSel}
              onChange={(_, v) => setProveedorSel(v)}
              renderInput={(params) => <TextField {...params} label="Proveedor *" size="small" />}
            />
          ) : (
            <TextField
              label="ID Entidad Financiera *" size="small" type="number"
              value={idEntidadFinanciera}
              onChange={(e) => setIdEntidadFinanciera(e.target.value)}
            />
          )}

          <TextField
            label="Monto total (S/) *" size="small" type="number"
            inputProps={{ min: 0.01, step: 0.01 }}
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
          />

          <TextField
            label="Fecha emisión *" type="date" size="small" value={fechaEmision}
            onChange={(e) => setFechaEmision(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />

          <TextField
            select label="Modo de pago *" size="small" value={modoPago}
            onChange={(e) => setModoPago(e.target.value)}
          >
            {MODOS_PAGO.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
          </TextField>

          <TextField
            select label="Tipo de letra *" size="small" value={tipoLetra}
            onChange={(e) => setTipoLetra(e.target.value)}
          >
            {TIPOS_LETRA.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
          </TextField>

          <TextField
            label="N° de letras *" size="small" type="number"
            inputProps={{ min: 1, max: 24, step: 1 }}
            value={numeroLetras}
            onChange={(e) => setNumeroLetras(Math.max(1, parseInt(e.target.value) || 1))}
          />
        </Box>
      </Paper>

      {letras.length > 0 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Box display="flex" alignItems="center" gap={2} mb={2}>
            <Typography variant="subtitle1" fontWeight={700}>Programa de Letras</Typography>
            {Math.abs(totalLetras - montoNum) > 0.02 && (
              <Typography variant="caption" color="error.main">
                Suma letras: S/ {totalLetras.toFixed(2)} ≠ Monto: S/ {montoNum.toFixed(2)}
              </Typography>
            )}
          </Box>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Fecha Emisión</TableCell>
                  <TableCell>Fecha Límite</TableCell>
                  <TableCell align="right">Importe (S/)</TableCell>
                  <TableCell>Ref. Documento</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {letras.map((letra, idx) => (
                  <TableRow key={idx}>
                    <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>{letra.numeroLetra}</TableCell>
                    <TableCell>
                      <TextField
                        type="date" size="small" value={letra.fechaEmision}
                        onChange={(e) => actualizarLetra(idx, 'fechaEmision', e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        sx={{ width: 150 }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        type="date" size="small" value={letra.fechaLimite}
                        onChange={(e) => actualizarLetra(idx, 'fechaLimite', e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        sx={{ width: 150 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <TextField
                        type="number" size="small"
                        inputProps={{ min: 0.01, step: 0.01, style: { textAlign: 'right' } }}
                        value={letra.importe}
                        onChange={(e) => actualizarLetra(idx, 'importe', parseFloat(e.target.value) || 0)}
                        sx={{ width: 120 }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small" value={letra.documentoReferencia ?? ''}
                        onChange={(e) => actualizarLetra(idx, 'documentoReferencia', e.target.value || null)}
                        placeholder="Opcional"
                        sx={{ width: 150 }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Box mt={2} display="flex" justifyContent="flex-end">
            <Box minWidth={220}>
              <Divider sx={{ mb: 1 }} />
              <Box display="flex" justifyContent="space-between">
                <Typography fontWeight={700}>Total letras</Typography>
                <Typography fontWeight={700} color="primary.main">{`S/ ${totalLetras.toFixed(2)}`}</Typography>
              </Box>
            </Box>
          </Box>
        </Paper>
      )}

      <Box display="flex" gap={2} justifyContent="flex-end">
        <Button
          variant="outlined" startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/compras/creditos')} disabled={guardando}
        >
          Cancelar
        </Button>
        <Button
          variant="contained" color="primary" onClick={handleGuardar}
          disabled={guardando} startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {guardando ? 'Registrando...' : 'Registrar crédito'}
        </Button>
      </Box>
    </Box>
  )
}
