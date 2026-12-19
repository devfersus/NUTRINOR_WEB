import type { AlmacenDTO, ProductoListadoDTO } from '../../pages/Inventario/interface/IInventario'

/** Almacén habitual del producto, si tiene uno y está entre los que se pueden elegir. */
export function almacenHabitual(
  producto: ProductoListadoDTO | null | undefined, almacenes: AlmacenDTO[],
): number | undefined {
  return almacenes.find((a) => a.id === producto?.idAlmacen)?.id
}
