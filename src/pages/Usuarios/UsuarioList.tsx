import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import KeyIcon from '@mui/icons-material/Key'

import PageHeader from '../../shared/components/PageHeader'
import BotonExcel from '../../shared/components/BotonExcel'
import ListSkeleton from '../../shared/components/ListSkeleton'
import EstadoChip from '../../shared/components/EstadoChip'
import CampoClave from '../Auth/CampoClave'
import { textoActivo } from '../../shared/utils/excel'
import { esUsuarioActual } from '../../shared/utils/permisos'
import { mensajeError } from '../../shared/api/errores'
import { actualizarUsuario, asignarClave, crearUsuario, getUsuarios, type Perfil, type UsuarioDTO } from './usuariosApi'

const PERFILES: Record<Perfil, string> = {
  ADMINISTRADOR: 'Administrador',
  VENDEDOR: 'Vendedor (caja, ventas y traslados)',
}

const AYUDA_CLAVE = 'Mínimo 8 caracteres. Es temporal: la persona elegirá la suya al ingresar.'

function textoClave(u: UsuarioDTO) {
  if (!u.tieneClave) return 'Sin contraseña'
  return u.claveTemporal ? 'Temporal' : 'Propia'
}

type Dialogo = { tipo: 'nuevo' } | { tipo: 'editar' | 'clave'; usuario: UsuarioDTO }

const TITULOS = { nuevo: 'Nuevo usuario', editar: 'Editar usuario', clave: 'Asignar contraseña' }

function UsuarioDialog({ dialogo, onClose, onGuardado }: { dialogo: Dialogo; onClose: () => void; onGuardado: () => void }) {
  const usuario = dialogo.tipo === 'nuevo' ? null : dialogo.usuario
  const [nombre, setNombre] = useState(usuario?.nombre ?? '')
  const [nombreUsuario, setNombreUsuario] = useState(usuario?.nombreUsuario ?? '')
  const [perfil, setPerfil] = useState<Perfil>(usuario?.perfil ?? 'VENDEDOR')
  const [activo, setActivo] = useState(usuario?.activo ?? true)
  const [clave, setClave] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    setError(null)
    try {
      if (dialogo.tipo === 'nuevo') await crearUsuario({ nombre, nombreUsuario, perfil, clave })
      else if (dialogo.tipo === 'editar') await actualizarUsuario(dialogo.usuario.id, { nombre, perfil, activo })
      else await asignarClave(dialogo.usuario.id, clave)
      onGuardado()
    } catch (err) {
      setError(mensajeError(err, 'No se pudo guardar el usuario.'))
      setGuardando(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>{TITULOS[dialogo.tipo]}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            {dialogo.tipo === 'clave' ? (
              <Typography variant="body2">
                Contraseña para <b>{nombre}</b> ({nombreUsuario}). Si tiene una sesión abierta, se cerrará.
              </Typography>
            ) : (
              <>
                <TextField label="Nombre" required fullWidth autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} />
                <TextField
                  label="Usuario para ingresar" required fullWidth disabled={!!usuario} autoComplete="off"
                  value={nombreUsuario} onChange={(e) => setNombreUsuario(e.target.value)}
                />
                <TextField select label="Perfil" fullWidth value={perfil} onChange={(e) => setPerfil(e.target.value as Perfil)}>
                  {Object.entries(PERFILES).map(([valor, texto]) => <MenuItem key={valor} value={valor}>{texto}</MenuItem>)}
                </TextField>
              </>
            )}
            {dialogo.tipo === 'editar' ? (
              <TextField select label="Estado" fullWidth value={String(activo)} onChange={(e) => setActivo(e.target.value === 'true')}>
                <MenuItem value="true">Activo</MenuItem>
                <MenuItem value="false">Inactivo (no puede ingresar)</MenuItem>
              </TextField>
            ) : (
              <CampoClave label="Contraseña temporal" value={clave} onChange={setClave} autoComplete="new-password" helperText={AYUDA_CLAVE} />
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} variant="outlined" disabled={guardando}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : 'Guardar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default function UsuarioList() {
  const [items, setItems] = useState<UsuarioDTO[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)

  const cargar = useCallback(async () => {
    setError(null)
    try {
      setItems(await getUsuarios())
    } catch (e) {
      setError(mensajeError(e, 'No se pudieron cargar los usuarios.'))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { void cargar() }, [cargar])

  return (
    <Box>
      <PageHeader
        titulo="Usuarios"
        subtitulo="Quién puede ingresar al sistema y con qué perfil"
        accionExtra={(
          <BotonExcel
            nombre="Usuarios"
            filas={items}
            columnas={[
              { titulo: 'Nombre', valor: (u) => u.nombre },
              { titulo: 'Usuario', valor: (u) => u.nombreUsuario },
              { titulo: 'Perfil', valor: (u) => PERFILES[u.perfil] },
              { titulo: 'Contraseña', valor: textoClave },
              { titulo: 'Estado', valor: (u) => textoActivo(u.activo) },
            ]}
          />
        )}
        labelBoton="Nuevo usuario"
        onAgregar={() => setDialogo({ tipo: 'nuevo' })}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Usuario</TableCell>
                <TableCell>Perfil</TableCell>
                <TableCell>Contraseña</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            {cargando ? <ListSkeleton rows={5} cols={6} /> : (
              <TableBody>
                {items.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={600}>{u.nombre}</Typography></TableCell>
                    <TableCell>{u.nombreUsuario}</TableCell>
                    <TableCell>{PERFILES[u.perfil]}</TableCell>
                    <TableCell>
                      <Chip size="small" variant="outlined" label={textoClave(u)} color={u.tieneClave ? 'default' : 'warning'} />
                    </TableCell>
                    <TableCell><EstadoChip activo={u.activo} /></TableCell>
                    <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Editar">
                        <IconButton size="small" aria-label={`Editar ${u.nombre}`} onClick={() => setDialogo({ tipo: 'editar', usuario: u })}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {/* La propia se cambia desde el menú de usuario */}
                      <Tooltip title={esUsuarioActual(u.nombreUsuario) ? '' : 'Asignar contraseña'}>
                        <span>
                          <IconButton
                            size="small" aria-label={`Asignar contraseña a ${u.nombre}`} disabled={esUsuarioActual(u.nombreUsuario)}
                            onClick={() => setDialogo({ tipo: 'clave', usuario: u })}
                          >
                            <KeyIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
          </Table>
        </TableContainer>
      </Paper>

      {dialogo && (
        <UsuarioDialog
          dialogo={dialogo}
          onClose={() => setDialogo(null)}
          onGuardado={() => { setDialogo(null); void cargar() }}
        />
      )}
    </Box>
  )
}
