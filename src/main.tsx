import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { ThemeProvider, CssBaseline } from '@mui/material'

import { theme } from './shared/theme/theme'
import ErrorBoundary from './shared/ErrorBoundary'
import { puedeVer, rutaInicial } from './shared/utils/permisos'

import LoginPage from './pages/Auth/LoginPage'
import NutrinorLayout from './pages/main/NutrinorLayout'

// Contactos
import ClienteList from './pages/Contactos/Clientes/ClienteList'
import EmpleadoList from './pages/Contactos/Empleados/EmpleadoList'
import ProveedorList from './pages/Contactos/Proveedores/ProveedorList'
import CategoriaClienteList from './pages/Contactos/Catalogos/CategoriaClienteList'
import CategoriaProveedorList from './pages/Contactos/Catalogos/CategoriaProveedorList'
import RolList from './pages/Contactos/Catalogos/RolList'

// Inventario
import ProductoList from './pages/Inventario/Productos/ProductoList'
import KardexList from './pages/Inventario/Kardex/KardexList'
import CategoriaList from './pages/Inventario/Categorias/CategoriaList'
import UnidadMedidaList from './pages/Inventario/UnidadesMedida/UnidadMedidaList'
import AlmacenList from './pages/Inventario/Almacenes/AlmacenList'
import DescuentoList from './pages/Inventario/Descuentos/DescuentoList'

// Almacén
import MovimientoList from './pages/Almacen/Movimientos/MovimientoList'
import TomaInventarioList from './pages/Almacen/TomasInventario/TomaInventarioList'
import SolicitudTrasladoList from './pages/Almacen/SolicitudesTraslado/SolicitudTrasladoList'

// Ventas
import VentaList from './pages/Ventas/Ventas/VentaList'
import VentaForm from './pages/Ventas/Ventas/VentaForm'
import ProformaList from './pages/Ventas/Proformas/ProformaList'
import ProformaForm from './pages/Ventas/Proformas/ProformaForm'

// Compras
import CompraList from './pages/Compras/Compras/CompraList'
import CompraForm from './pages/Compras/Compras/CompraForm'
import OrdenCompraList from './pages/Compras/Ordenes/OrdenCompraList'
import OrdenCompraForm from './pages/Compras/Ordenes/OrdenCompraForm'
import CreditoCompraList from './pages/Compras/Creditos/CreditoCompraList'
import CreditoCompraForm from './pages/Compras/Creditos/CreditoCompraForm'

// Caja
import CajaList from './pages/Caja/CajaList'

// Bancos
import CuentaList from './pages/Bancos/Cuentas/CuentaList'
import MovimientoFinancieroList from './pages/Bancos/Movimientos/MovimientoFinancieroList'

// Producción
import LoteList from './pages/Produccion/Lotes/LoteList'
import FormulaList from './pages/Produccion/Formulas/FormulaList'

// Reportes
import ReportesPage from './pages/Reportes/ReportesPage'
import ActividadPage from './pages/Reportes/ActividadPage'

// Usuarios
import UsuarioList from './pages/Usuarios/UsuarioList'

// Inventario — Bonificaciones
import BonificacionList from './pages/Inventario/Bonificaciones/BonificacionList'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />
  // La raíz ya redirige; el resto vuelve al inicio si el perfil no tiene esa pantalla
  if (pathname !== '/' && !puedeVer(pathname)) return <Navigate to="/" replace />
  return <>{children}</>
}

/** Primera pantalla según el perfil (se calcula al entrar, no al cargar la app). */
function Inicio() {
  return <Navigate to={rutaInicial()} replace />
}

/** El token se lee al entrar a la ruta: si se leyera al cargar la app, cerrar sesión dejaba la pantalla en blanco. */
function Ingreso() {
  return localStorage.getItem('token') ? <Navigate to="/" replace /> : <LoginPage />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login */}
        <Route
          path="/login"
          element={<Ingreso />}
        />

        {/* Layout protegido */}
        <Route
          path="/"
          element={
            <RequireAuth>
              <NutrinorLayout />
            </RequireAuth>
          }
        >
          {/* Redirect raíz */}
          <Route index element={<Inicio />} />

          {/* ─── CONTACTOS ─── */}
          <Route path="contactos/clientes" element={<ClienteList />} />
          <Route path="contactos/empleados" element={<EmpleadoList />} />
          <Route path="contactos/proveedores" element={<ProveedorList />} />
          <Route path="contactos/categorias-cliente" element={<CategoriaClienteList />} />
          <Route path="contactos/categorias-proveedor" element={<CategoriaProveedorList />} />
          <Route path="contactos/roles" element={<RolList />} />

          {/* ─── INVENTARIO ─── */}
          <Route path="inventario/productos" element={<ProductoList />} />
          <Route path="inventario/kardex" element={<KardexList />} />
          <Route path="inventario/categorias" element={<CategoriaList />} />
          <Route path="inventario/almacenes" element={<AlmacenList />} />
          <Route path="inventario/unidades-medida" element={<UnidadMedidaList />} />
          <Route path="inventario/descuentos" element={<DescuentoList />} />
          <Route path="inventario/bonificaciones" element={<BonificacionList />} />

          {/* ─── ALMACÉN ─── */}
          <Route path="almacen/movimientos" element={<MovimientoList />} />
          <Route path="almacen/tomas-inventario" element={<TomaInventarioList />} />
          <Route path="almacen/solicitudes-traslado" element={<SolicitudTrasladoList />} />

          {/* ─── VENTAS ─── */}
          <Route path="ventas" element={<VentaList />} />
          <Route path="ventas/nueva" element={<VentaForm />} />
          <Route path="ventas/proformas" element={<ProformaList />} />
          <Route path="ventas/proformas/nueva" element={<ProformaForm />} />

          {/* ─── COMPRAS ─── */}
          <Route path="compras" element={<CompraList />} />
          <Route path="compras/nueva" element={<CompraForm />} />
          <Route path="compras/ordenes" element={<OrdenCompraList />} />
          <Route path="compras/ordenes/nueva" element={<OrdenCompraForm />} />
          <Route path="compras/creditos" element={<CreditoCompraList />} />
          <Route path="compras/creditos/nueva" element={<CreditoCompraForm />} />

          {/* ─── CAJA ─── */}
          <Route path="caja" element={<CajaList />} />

          {/* ─── BANCOS ─── */}
          <Route path="bancos/cuentas" element={<CuentaList />} />
          <Route path="bancos/movimientos" element={<MovimientoFinancieroList />} />

          {/* ─── PRODUCCIÓN ─── */}
          <Route path="produccion/lotes" element={<LoteList />} />
          <Route path="produccion/formulas" element={<FormulaList />} />

          {/* ─── REPORTES ─── */}
          <Route path="reportes" element={<ReportesPage />} />
          <Route path="reportes/actividad" element={<ActividadPage />} />

          {/* ─── USUARIOS ─── */}
          <Route path="usuarios" element={<UsuarioList />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </ThemeProvider>
  </StrictMode>,
)
