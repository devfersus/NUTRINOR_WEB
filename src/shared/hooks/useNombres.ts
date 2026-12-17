import { useEffect, useState } from 'react'
import { getProveedores, getClientes, getEmpleados } from '../../pages/Contactos/api/contactosApi'
import { getProductos, getAlmacenes } from '../../pages/Inventario/api/inventarioApi'

export type Catalogo = 'proveedores' | 'clientes' | 'empleados' | 'productos' | 'almacenes'

/** Recorre todas las páginas de un listado paginado (incluye inactivos) */
async function todasLasPaginas<T>(
  cargar: (pagina: number) => Promise<{ items: T[]; totalPaginas: number }>,
): Promise<T[]> {
  const primera = await cargar(1)
  const resto = await Promise.all(
    Array.from({ length: Math.max(0, primera.totalPaginas - 1) }, (_, i) => cargar(i + 2)),
  )
  return [primera, ...resto].flatMap((r) => r.items)
}

const cargadores: Record<Catalogo, () => Promise<Map<number, string>>> = {
  proveedores: async () => new Map((await todasLasPaginas((p) => getProveedores({ pagina: p, tamanoPagina: 100 })))
    .map((x) => [x.id, x.razonSocial])),
  clientes: async () => new Map((await todasLasPaginas((p) => getClientes({ pagina: p, tamanoPagina: 100 })))
    .map((x) => [x.id, x.nombreCompleto])),
  empleados: async () => new Map((await todasLasPaginas((p) => getEmpleados({ pagina: p, tamanoPagina: 100 })))
    .map((x) => [x.id, x.nombreCompleto])),
  productos: async () => new Map((await todasLasPaginas((p) => getProductos({ pagina: p, tamanoPagina: 100 })))
    .map((x) => [x.id, x.descripcion])),
  almacenes: async () => new Map((await getAlmacenes(true)).map((x) => [x.id, x.nombre])),
}

// Caché por sesión de la página: cada catálogo se pide una sola vez
const cache = new Map<Catalogo, Promise<Map<number, string>>>()

function obtener(c: Catalogo) {
  if (!cache.has(c)) {
    const p = cargadores[c]().catch((e) => { cache.delete(c); throw e })
    cache.set(c, p)
  }
  return cache.get(c)!
}

/** Olvida un catálogo en caché (por ejemplo, después de crear un proveedor). */
export function invalidarNombres(c: Catalogo) { cache.delete(c) }

/**
 * Devuelve una función que traduce un id a su nombre ("#id" mientras carga o si no existe).
 * Uso: const nombreProveedor = useNombres('proveedores'); nombreProveedor(compra.idProveedor)
 */
export function useNombres(c: Catalogo): (id: number | null | undefined) => string {
  const [mapa, setMapa] = useState<Map<number, string>>(new Map())
  useEffect(() => {
    let vivo = true
    obtener(c).then((m) => { if (vivo) setMapa(m) }).catch(() => { /* se muestra #id */ })
    return () => { vivo = false }
  }, [c])
  return (id) => (id == null ? '—' : mapa.get(id) ?? `#${id}`)
}
