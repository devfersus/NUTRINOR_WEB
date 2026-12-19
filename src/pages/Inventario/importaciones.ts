/** Qué se puede cargar desde Excel en cada pantalla de Inventario. Se usa con BotonImportarExcel. */
import type { ColumnaImportar } from '../../shared/components/BotonImportarExcel'
import { crearHoja } from '../../shared/utils/excel'
import {
  getAlmacenes, getCategorias, getProductosActivos, getUnidadesMedida, getUnidadesSunat, importarInventario,
} from './api/inventarioApi'

export const hojaLista = (nombre: string, titulo: string, valores: string[]) =>
  crearHoja(nombre, [{ titulo, valor: (v) => v }], valores)

export const hojaUnidades = async () =>
  hojaLista('Unidades válidas', 'Unidad de medida', (await getUnidadesMedida()).map((u) => `${u.nombre} (${u.abreviatura})`))

const hojaCategorias = async () =>
  hojaLista('Categorías válidas', 'Categoría', (await getCategorias()).map((c) => c.descripcion))

export const hojaAlmacenes = async () =>
  hojaLista('Almacenes válidos', 'Almacén', (await getAlmacenes()).map((a) => a.nombre))

export const hojaProductos = async () => crearHoja('Productos válidos', [
  { titulo: 'Código interno', valor: (p) => p.codigoInterno },
  { titulo: 'Descripción', valor: (p) => p.descripcion },
], await getProductosActivos())

const VIGENCIA: ColumnaImportar[] = [
  { campo: 'fechaDesde', titulo: 'Fecha desde', obligatoria: true, alias: ['desde', 'fecha inicio'] },
  { campo: 'fechaHasta', titulo: 'Fecha hasta', obligatoria: true, alias: ['hasta', 'fecha fin'] },
  { campo: 'limiteUso', titulo: 'Límite de uso', alias: ['limite de usos'] },
  { campo: 'aplicaA', titulo: 'Aplica a', obligatoria: true },
  { campo: 'detalle', titulo: 'Productos o categorías', obligatoria: true, alias: ['productos', 'categorias'] },
]

export const importarProductos = {
  singular: 'producto',
  plural: 'productos',
  nota: 'El stock no se carga aquí.',
  columnas: [
    { campo: 'codigoInterno', titulo: 'Código interno', alias: ['codigo'] },
    { campo: 'codigoBarra', titulo: 'Código de barras', alias: ['codigo de barra'] },
    { campo: 'descripcion', titulo: 'Descripción', obligatoria: true, alias: ['producto', 'nombre'] },
    { campo: 'categoria', titulo: 'Categoría' },
    { campo: 'unidad', titulo: 'Unidad de medida', obligatoria: true, alias: ['unidad'] },
    { campo: 'precioVenta', titulo: 'Precio venta', obligatoria: true, alias: ['precio de venta'] },
    { campo: 'precioCompra', titulo: 'Precio compra', alias: ['precio de compra'] },
    { campo: 'stockMinimo', titulo: 'Stock mínimo' },
    { campo: 'almacen', titulo: 'Almacén', alias: ['almacen habitual'] },
  ],
  ayudas: () => Promise.all([hojaUnidades(), hojaCategorias(), hojaAlmacenes()]),
  importar: importarInventario('/productos'),
}

export const importarCategorias = {
  singular: 'categoría',
  plural: 'categorías',
  columnas: [{ campo: 'descripcion', titulo: 'Descripción', obligatoria: true, alias: ['categoria', 'nombre'] }],
  importar: importarInventario('/catalogos/categorias'),
}

export const importarAlmacenes = {
  singular: 'almacén',
  plural: 'almacenes',
  columnas: [
    { campo: 'nombre', titulo: 'Nombre', obligatoria: true, alias: ['almacen'] },
    { campo: 'ubicacion', titulo: 'Ubicación', alias: ['direccion'] },
  ],
  importar: importarInventario('/catalogos/almacenes'),
}

export const importarUnidades = {
  singular: 'unidad de medida',
  plural: 'unidades de medida',
  nota: 'La abreviatura admite hasta 5 caracteres.',
  columnas: [
    { campo: 'nombre', titulo: 'Nombre', obligatoria: true, alias: ['unidad', 'unidad de medida'] },
    { campo: 'abreviatura', titulo: 'Abreviatura', obligatoria: true },
    { campo: 'codigoSunat', titulo: 'Código SUNAT', obligatoria: true },
  ],
  ayudas: async () => [crearHoja('Códigos SUNAT', [
    { titulo: 'Código', valor: (u) => u.id },
    { titulo: 'Descripción', valor: (u) => u.descripcion },
  ], await getUnidadesSunat())],
  importar: importarInventario('/catalogos/unidades-medida'),
}

const NOTA_ALCANCE = 'Si aplica a varios productos o categorías, sepárelos con punto y coma (;).'

export const importarDescuentos = {
  singular: 'descuento',
  plural: 'descuentos',
  nota: NOTA_ALCANCE,
  columnas: [
    { campo: 'tipo', titulo: 'Tipo', obligatoria: true, alias: ['tipo de descuento'] },
    { campo: 'valor', titulo: 'Valor', obligatoria: true },
    ...VIGENCIA,
  ],
  ayudas: async () => [
    hojaLista('Tipos', 'Tipo', ['Porcentaje', 'Monto']),
    hojaLista('Aplica a', 'Aplica a', ['Productos', 'Categorías']),
    ...await Promise.all([hojaProductos(), hojaCategorias()]),
  ],
  importar: importarInventario('/descuentos'),
}

export const importarBonificaciones = {
  singular: 'bonificación',
  plural: 'bonificaciones',
  nota: `"Producto gratis" usa producto y cantidad a bonificar; "Rebate monetario" usa valor y si es porcentaje. ${NOTA_ALCANCE}`,
  columnas: [
    { campo: 'nombre', titulo: 'Nombre', obligatoria: true, alias: ['bonificacion'] },
    { campo: 'tipo', titulo: 'Tipo', obligatoria: true, alias: ['tipo de bonificacion'] },
    { campo: 'productoBonificar', titulo: 'Producto a bonificar' },
    { campo: 'cantidadBonificacion', titulo: 'Cantidad a bonificar', alias: ['cantidad bonificacion'] },
    { campo: 'valor', titulo: 'Valor' },
    { campo: 'esPorcentaje', titulo: 'Es porcentaje' },
    { campo: 'cantidadMinima', titulo: 'Cantidad mínima', obligatoria: true },
    { campo: 'unidad', titulo: 'Unidad de medida', obligatoria: true, alias: ['unidad'] },
    ...VIGENCIA,
  ],
  ayudas: async () => [
    hojaLista('Tipos', 'Tipo', ['Producto gratis', 'Rebate monetario']),
    hojaLista('Es porcentaje', 'Es porcentaje', ['Sí', 'No']),
    hojaLista('Aplica a', 'Aplica a', ['Productos', 'Categorías']),
    ...await Promise.all([hojaUnidades(), hojaProductos(), hojaCategorias()]),
  ],
  importar: importarInventario('/bonificaciones'),
}
