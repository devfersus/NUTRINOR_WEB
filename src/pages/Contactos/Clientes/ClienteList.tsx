import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Tooltip, Typography, Alert,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import RestoreIcon from '@mui/icons-material/RestoreFromTrash'

import PageHeader from '../../../shared/components/PageHeader'
import BotonExcel from '../../../shared/components/BotonExcel'
import { textoActivo } from '../../../shared/utils/excel'
import BuscadorTabla from '../../../shared/components/BuscadorTabla'
import ListSkeleton from '../../../shared/components/ListSkeleton'
import EstadoChip from '../../../shared/components/EstadoChip'
import PaginacionTabla from '../../../shared/components/PaginacionTabla'
import ConfirmarEliminar from '../../../shared/components/ConfirmarEliminar'

import { getClientes, eliminarCliente, restaurarCliente } from '../api/contactosApi'
import type { ClienteListadoDTO } from '../interface/IContacto'
import type { RespuestaPaginada } from '../../../shared/types/pagination'
import ClienteForm from './ClienteForm'
import { mensajeError } from '../../../shared/api/errores'

export default function ClienteList() {
  const [data, setData] = useState<RespuestaPaginada<ClienteListadoDTO> | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)
  const [busqueda, setBusqueda] = useState('')

  // Modal Form
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // Confirmar eliminar
  const [eliminarId, setEliminarId] = useState<number | null>(null)
  const [eliminando, setEliminando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const resultado = await getClientes({ pagina, tamanoPagina: 20, busqueda })
      setData(resultado)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo cargar la lista de clientes.'))
    } finally {
      setCargando(false)
    }
  }, [pagina, busqueda])

  useEffect(() => { void cargar() }, [cargar])

  async function handleEliminar() {
    if (!eliminarId) return
    setEliminando(true)
    try {
      await eliminarCliente(eliminarId)
      setEliminarId(null)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo eliminar el cliente.'))
    } finally {
      setEliminando(false)
    }
  }

  async function handleRestaurar(id: number) {
    try {
      await restaurarCliente(id)
      void cargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo restaurar el cliente.'))
    }
  }

  return (
    <Box>
      <PageHeader
        titulo="Clientes"
        subtitulo="Gestión de clientes registrados en el sistema"
        accionExtra={(
          <BotonExcel
            nombre="Clientes"
            filas={(p) => getClientes({ ...p, busqueda })}
            columnas={[
              { titulo: 'Nombre completo', valor: (x) => x.nombreCompleto },
              { titulo: 'Documento', valor: (x) => x.numeroDocumento },
              { titulo: 'Tipo', valor: (x) => (x.tipoCliente === '1' ? 'Jurídico' : 'Natural') },
              { titulo: 'Teléfono', valor: (x) => x.telefono },
              { titulo: 'Correo', valor: (x) => x.correo },
              { titulo: 'Estado', valor: (x) => textoActivo(x.activo) },
            ]}
          />
        )}
        labelBoton="Nuevo cliente"
        onAgregar={() => { setEditId(null); setFormOpen(true) }}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        {/* Barra de búsqueda */}
        <Box p={2} borderBottom="1px solid" borderColor="divider">
          <BuscadorTabla
            placeholder="Buscar por nombre, documento..."
            onBuscar={(texto) => { setBusqueda(texto); setPagina(1) }}
          />
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre completo</TableCell>
                <TableCell>Documento</TableCell>
                <TableCell>Teléfono</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? (
              <ListSkeleton rows={8} cols={5} />
            ) : (
              <TableBody>
                {data?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">No se encontraron clientes.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {data?.items.map((cliente) => (
                  <TableRow key={cliente.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{cliente.nombreCompleto}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{cliente.numeroDocumento}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{cliente.telefono ?? '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <EstadoChip activo={cliente.activo} />
                    </TableCell>
                    <TableCell align="center">
                      <Box display="flex" gap={0.5} justifyContent="center">
                        <Tooltip title="Editar">
                          <IconButton
                            size="small"
                            onClick={() => { setEditId(cliente.id); setFormOpen(true) }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {cliente.activo ? (
                          <Tooltip title="Eliminar">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => setEliminarId(cliente.id)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Restaurar">
                            <IconButton
                              size="small"
                              color="success"
                              onClick={() => handleRestaurar(cliente.id)}
                            >
                              <RestoreIcon fontSize="small" />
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
          <PaginacionTabla
            total={data.total}
            pagina={pagina}
            tamanoPagina={data.tamanoPagina}
            totalPaginas={data.totalPaginas}
            onChange={setPagina}
          />
        )}
      </Paper>

      {/* Modal Formulario */}
      <ClienteForm
        open={formOpen}
        id={editId}
        onClose={() => setFormOpen(false)}
        onGuardado={() => { setFormOpen(false); void cargar() }}
      />

      {/* Confirmar Eliminación */}
      <ConfirmarEliminar
        open={!!eliminarId}
        mensaje="El cliente será marcado como inactivo. Puedes restaurarlo después."
        onConfirmar={handleEliminar}
        onCancelar={() => setEliminarId(null)}
        cargando={eliminando}
      />
    </Box>
  )
}
