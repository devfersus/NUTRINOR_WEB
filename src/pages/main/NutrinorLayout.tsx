import { useState, type ReactNode } from 'react'
import {
  Box, Drawer, AppBar, Toolbar, Typography, IconButton,
  List, ListItemButton, ListItemIcon, ListItemText,
  Collapse, Divider, Tooltip, Avatar, Menu, MenuItem,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import ExpandLess from '@mui/icons-material/ExpandLess'
import ExpandMore from '@mui/icons-material/ExpandMore'
import LogoutIcon from '@mui/icons-material/Logout'
import PersonIcon from '@mui/icons-material/Person'
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline'
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined'
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import WarehouseOutlinedIcon from '@mui/icons-material/WarehouseOutlined'
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined'
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined'
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined'
import PrecisionManufacturingOutlinedIcon from '@mui/icons-material/PrecisionManufacturingOutlined'
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined'
import ScaleOutlinedIcon from '@mui/icons-material/ScaleOutlined'
import DiscountOutlinedIcon from '@mui/icons-material/DiscountOutlined'
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import ProformaIcon from '@mui/icons-material/RequestQuoteOutlined'
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined'
import ListAltOutlinedIcon from '@mui/icons-material/ListAltOutlined'
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined'
import LabelOutlinedIcon from '@mui/icons-material/LabelOutlined'
import WorkOutlineIcon from '@mui/icons-material/WorkOutline'
import HistoryIcon from '@mui/icons-material/History'
import KeyIcon from '@mui/icons-material/Key'
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined'
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined'

import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { logoutAction } from '../Auth/api/authApi'
import CambiarClaveDialog from '../Auth/CambiarClaveDialog'
import { nombreSesion, puedeVer } from '../../shared/utils/permisos'

const DRAWER_WIDTH = 260

interface NavItem {
  id: string
  label: string
  icon: ReactNode
  path?: string
  children?: NavItem[]
}

const navItems: NavItem[] = [
  {
    id: 'contactos',
    label: 'Contactos',
    icon: <PeopleOutlineIcon />,
    children: [
      { id: 'clientes', label: 'Clientes', icon: <PersonIcon />, path: '/contactos/clientes' },
      { id: 'empleados', label: 'Empleados', icon: <BadgeOutlinedIcon />, path: '/contactos/empleados' },
      { id: 'proveedores', label: 'Proveedores', icon: <LocalShippingOutlinedIcon />, path: '/contactos/proveedores' },
      { id: 'cat-cliente', label: 'Cat. de cliente', icon: <LabelOutlinedIcon />, path: '/contactos/categorias-cliente' },
      { id: 'cat-proveedor', label: 'Cat. de proveedor', icon: <LabelOutlinedIcon />, path: '/contactos/categorias-proveedor' },
      { id: 'roles', label: 'Roles', icon: <WorkOutlineIcon />, path: '/contactos/roles' },
    ],
  },
  {
    id: 'inventario',
    label: 'Inventario',
    icon: <Inventory2OutlinedIcon />,
    children: [
      { id: 'productos', label: 'Productos', icon: <Inventory2OutlinedIcon />, path: '/inventario/productos' },
      { id: 'kardex', label: 'Kardex', icon: <ReceiptLongOutlinedIcon />, path: '/inventario/kardex' },
      { id: 'categorias', label: 'Categorías', icon: <CategoryOutlinedIcon />, path: '/inventario/categorias' },
      { id: 'almacenes', label: 'Almacenes', icon: <WarehouseOutlinedIcon />, path: '/inventario/almacenes' },
      { id: 'unidades', label: 'Unidades de medida', icon: <ScaleOutlinedIcon />, path: '/inventario/unidades-medida' },
      { id: 'descuentos', label: 'Descuentos', icon: <DiscountOutlinedIcon />, path: '/inventario/descuentos' },
      { id: 'bonificaciones', label: 'Bonificaciones', icon: <LabelOutlinedIcon />, path: '/inventario/bonificaciones' },
    ],
  },
  {
    id: 'almacen',
    label: 'Almacén',
    icon: <WarehouseOutlinedIcon />,
    children: [
      { id: 'movimientos', label: 'Movimientos', icon: <SwapHorizOutlinedIcon />, path: '/almacen/movimientos' },
      { id: 'tomas', label: 'Toma de inventario', icon: <AssignmentOutlinedIcon />, path: '/almacen/tomas-inventario' },
      { id: 'traslados', label: 'Solicitudes traslado', icon: <LocalShippingOutlinedIcon />, path: '/almacen/solicitudes-traslado' },
    ],
  },
  {
    id: 'ventas',
    label: 'Ventas',
    icon: <ShoppingCartOutlinedIcon />,
    children: [
      { id: 'ventas-lista', label: 'Ventas', icon: <ShoppingCartOutlinedIcon />, path: '/ventas' },
      { id: 'proformas', label: 'Proformas', icon: <ProformaIcon />, path: '/ventas/proformas' },
    ],
  },
  {
    id: 'compras',
    label: 'Compras',
    icon: <ListAltOutlinedIcon />,
    children: [
      { id: 'compras-lista', label: 'Compras', icon: <ListAltOutlinedIcon />, path: '/compras' },
      { id: 'ordenes', label: 'Órdenes de compra', icon: <AssignmentOutlinedIcon />, path: '/compras/ordenes' },
      { id: 'creditos', label: 'Créditos', icon: <CreditCardOutlinedIcon />, path: '/compras/creditos' },
    ],
  },
  {
    id: 'caja',
    label: 'Caja',
    icon: <PointOfSaleOutlinedIcon />,
    children: [
      { id: 'caja-registros', label: 'Registros de caja', icon: <PointOfSaleOutlinedIcon />, path: '/caja' },
    ],
  },
  {
    id: 'bancos',
    label: 'Bancos',
    icon: <AccountBalanceOutlinedIcon />,
    children: [
      { id: 'cuentas', label: 'Cuentas financieras', icon: <AccountBalanceWalletOutlinedIcon />, path: '/bancos/cuentas' },
      { id: 'movimientos-banco', label: 'Movimientos', icon: <SwapHorizOutlinedIcon />, path: '/bancos/movimientos' },
    ],
  },
  {
    id: 'produccion',
    label: 'Producción',
    icon: <PrecisionManufacturingOutlinedIcon />,
    children: [
      { id: 'lotes', label: 'Lotes de producción', icon: <PrecisionManufacturingOutlinedIcon />, path: '/produccion/lotes' },
      { id: 'formulas', label: 'Fórmulas balanceado', icon: <ListAltOutlinedIcon />, path: '/produccion/formulas' },
    ],
  },
  {
    id: 'reportes',
    label: 'Reportes',
    icon: <AssessmentOutlinedIcon />,
    children: [
      { id: 'reportes-ventas', label: 'Ventas y ganancias', icon: <AssessmentOutlinedIcon />, path: '/reportes' },
      { id: 'actividad', label: 'Actividad de usuarios', icon: <HistoryIcon />, path: '/reportes/actividad' },
    ],
  },
  {
    id: 'seguridad',
    label: 'Seguridad',
    icon: <ManageAccountsOutlinedIcon />,
    children: [
      { id: 'usuarios', label: 'Usuarios', icon: <ManageAccountsOutlinedIcon />, path: '/usuarios' },
    ],
  },
]

/** Menú con solo las pantallas que el perfil puede ver (sin grupos vacíos). */
function menuPermitido() {
  return navItems
    .map((g) => ({ ...g, children: g.children?.filter((c) => !!c.path && puedeVer(c.path)) }))
    .filter((g) => g.children?.length)
}

/** Ruta igual o subruta (evita que /ventas marque también /ventas-algo). */
function coincide(pathname: string, path?: string) {
  return !!path && (pathname === path || pathname.startsWith(path + '/'))
}

/** Hijo activo: el de ruta más larga que coincide (así /compras no se marca en /compras/ordenes). */
function hijoActivo(pathname: string, children: NavItem[] = []) {
  return children
    .filter((c) => coincide(pathname, c.path))
    .sort((a, b) => (b.path?.length ?? 0) - (a.path?.length ?? 0))[0]?.id
}

function NavGroup({ item }: { item: NavItem }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(() =>
    !!hijoActivo(location.pathname, item.children),
  )

  const activoId = hijoActivo(location.pathname, item.children)
  const isChildActive = !!activoId

  if (!item.children) {
    return (
      <ListItemButton
        selected={location.pathname === item.path}
        onClick={() => item.path && navigate(item.path)}
        sx={{ borderRadius: 2, mx: 1, mb: 0.5 }}
      >
        <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>{item.icon}</ListItemIcon>
        <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14 }} />
      </ListItemButton>
    )
  }

  return (
    <>
      <ListItemButton
        onClick={() => setOpen((v) => !v)}
        sx={{
          borderRadius: 2,
          mx: 1,
          mb: 0.5,
          color: isChildActive ? 'primary.main' : 'text.primary',
          '& .MuiListItemIcon-root': { color: isChildActive ? 'primary.main' : 'text.secondary' },
        }}
      >
        <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
        <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14, fontWeight: 500 }} />
        {open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
      </ListItemButton>
      <Collapse in={open}>
        <List disablePadding sx={{ pl: 2 }}>
          {item.children.map((child) => (
            <ListItemButton
              key={child.id}
              selected={child.id === activoId}
              onClick={() => child.path && navigate(child.path)}
              sx={{
                borderRadius: 2,
                mx: 1,
                mb: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'white',
                  '& .MuiListItemIcon-root': { color: 'white' },
                  '&:hover': { bgcolor: 'primary.dark' },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}>
                <Box sx={{ '& .MuiSvgIcon-root': { fontSize: 18 } }}>{child.icon}</Box>
              </ListItemIcon>
              <ListItemText primary={child.label} primaryTypographyProps={{ fontSize: 13 }} />
            </ListItemButton>
          ))}
        </List>
      </Collapse>
    </>
  )
}

export default function NutrinorLayout() {
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const [claveOpen, setClaveOpen] = useState(false)

  async function handleLogout() {
    try {
      await logoutAction()
    } catch {
      // Continuar con logout aunque falle la petición
    } finally {
      localStorage.removeItem('token')
      navigate('/login', { replace: true })
    }
  }

  const drawerContent = (
    <Box height="100%" display="flex" flexDirection="column">
      {/* Header del sidebar */}
      <Box px={2} py={2.5} display="flex" alignItems="center" gap={1.5}>
        <Box
          width={32}
          height={32}
          borderRadius="50%"
          bgcolor="primary.main"
          display="flex"
          alignItems="center"
          justifyContent="center"
          flexShrink={0}
        >
          <Typography fontWeight={700} color="white" fontSize={13}>N</Typography>
        </Box>
        <Box>
          <Typography fontWeight={700} fontSize={14} lineHeight={1.2}>
            NUTRINOR S.A.C.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Sistema de gestión
          </Typography>
        </Box>
      </Box>

      <Divider />

      {/* Navegación */}
      <Box flex={1} overflow="auto" py={1}>
        <List disablePadding>
          {menuPermitido().map((item) => (
            <NavGroup key={item.id} item={item} />
          ))}
        </List>
      </Box>
    </Box>
  )

  return (
    <Box display="flex" minHeight="100vh">
      {/* Sidebar desktop */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Sidebar mobile */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Contenido principal */}
      <Box flex={1} display="flex" flexDirection="column" overflow="hidden">
        {/* AppBar */}
        <AppBar
          position="static"
          color="inherit"
          elevation={0}
          sx={{ borderBottom: '1px solid', borderColor: 'divider' }}
        >
          <Toolbar sx={{ gap: 1 }}>
            <IconButton
              edge="start"
              onClick={() => setMobileOpen(true)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>

            <Box flex={1} />

            <Typography variant="body2" color="text.secondary">{nombreSesion()}</Typography>
            <Tooltip title="Opciones de usuario">
              <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="small">
                <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14 }}>U</Avatar>
              </IconButton>
            </Tooltip>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem
                onClick={() => { setAnchorEl(null); setClaveOpen(true) }}
                sx={{ gap: 1, fontSize: 14 }}
              >
                <KeyIcon fontSize="small" />
                Cambiar contraseña
              </MenuItem>
              <MenuItem
                onClick={handleLogout}
                sx={{ gap: 1, color: 'error.main', fontSize: 14 }}
              >
                <LogoutIcon fontSize="small" />
                Cerrar sesión
              </MenuItem>
            </Menu>
            {claveOpen && <CambiarClaveDialog onClose={() => setClaveOpen(false)} />}
          </Toolbar>
        </AppBar>

        {/* Contenido de las páginas */}
        <Box flex={1} overflow="auto" bgcolor="background.default">
          <Box maxWidth={1400} mx="auto" p={{ xs: 2, sm: 3 }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
