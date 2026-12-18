/** Qué se puede cargar desde Excel en cada pantalla de Almacén. Se usa con BotonImportarExcel. */
import type { ColumnaImportar } from '../../shared/components/BotonImportarExcel'
import { crearHoja } from '../../shared/utils/excel'
import { getAlmacenes } from '../Inventario/api/inventarioApi'
import { hojaLista, hojaProductos, hojaUnidades } from '../Inventario/importaciones'
import { getMotivos, getTiposOperacion, importarAlmacen } from './api/almacenApi'

const hojaAlmacenes = async () =>
  hojaLista('Almacenes válidos', 'Almacén', (await getAlmacenes()).map((a) => a.nombre))

const TIPO_MOVIMIENTO = { E: 'Entrada', S: 'Salida', T: 'Traslado' }
const ALMACENES_A_LLENAR = { E: 'Destino', S: 'Origen', T: 'Origen y destino' }

const PRODUCTO: ColumnaImportar = { campo: 'producto', titulo: 'Producto', obligatoria: true, alias: ['codigo', 'codigo interno', 'descripcion'] }
const UNIDAD: ColumnaImportar = { campo: 'unidad', titulo: 'Unidad de medida', alias: ['unidad'] }
const CANTIDAD: ColumnaImportar = { campo: 'cantidad', titulo: 'Cantidad', obligatoria: true }
const OBSERVACION: ColumnaImportar = { campo: 'observacion', titulo: 'Observación' }

const NOTA_PRODUCTO = 'El producto se escribe con su código o su descripción; si deja vacía la unidad, se usa la del producto.'

export const importarMovimientos = {
  titulo: 'movimientos',
  singular: 'producto en movimiento',
  plural: 'productos en movimiento',
  nota: `Las filas con el mismo N° de documento forman un solo movimiento. Se guardan en BORRADOR: el stock cambia recién al aplicarlos. ${NOTA_PRODUCTO}`,
  columnas: [
    { campo: 'numeroDocumento', titulo: 'N° documento', obligatoria: true, alias: ['nº documento', 'numero documento', 'numero de documento', 'documento'] },
    { campo: 'fecha', titulo: 'Fecha', obligatoria: true },
    { campo: 'tipoOperacion', titulo: 'Tipo de operación', obligatoria: true, alias: ['tipo operacion'] },
    { campo: 'motivo', titulo: 'Motivo' },
    { campo: 'almacenOrigen', titulo: 'Almacén origen', alias: ['origen'] },
    { campo: 'almacenDestino', titulo: 'Almacén destino', alias: ['destino'] },
    OBSERVACION, PRODUCTO, UNIDAD, CANTIDAD,
    { campo: 'costoUnitario', titulo: 'Costo unitario', alias: ['costo'] },
  ],
  ayudas: async () => {
    const [tipos, motivos, ...hojas] = await Promise.all([
      getTiposOperacion(), getMotivos(), hojaAlmacenes(), hojaProductos(), hojaUnidades(),
    ])
    return [
      crearHoja('Tipos de operación', [
        { titulo: 'Tipo de operación', valor: (t) => t.nombre },
        { titulo: 'Movimiento', valor: (t) => TIPO_MOVIMIENTO[t.tipoMovimiento] },
        { titulo: 'Almacén que se llena', valor: (t) => ALMACENES_A_LLENAR[t.tipoMovimiento] },
        { titulo: 'Costo unitario', valor: (t) => (t.tipoMovimiento === 'E' ? 'Obligatorio' : 'No se usa') },
      ], tipos),
      crearHoja('Motivos', [
        { titulo: 'Motivo', valor: (m) => m.nombre },
        { titulo: 'Tipo de operación', valor: (m) => tipos.find((t) => t.id === m.idTipoOperacion)?.nombre },
      ], motivos),
      ...hojas,
    ]
  },
  importar: importarAlmacen('/movimientos'),
}

export const importarSolicitudesTraslado = {
  titulo: 'solicitudes de traslado',
  singular: 'producto a trasladar',
  plural: 'productos a trasladar',
  nota: `Las filas con los mismos almacenes, fecha y observación forman una sola solicitud. Quedan PENDIENTES de aprobar. ${NOTA_PRODUCTO}`,
  columnas: [
    { campo: 'almacenOrigen', titulo: 'Almacén origen', obligatoria: true, alias: ['origen'] },
    { campo: 'almacenDestino', titulo: 'Almacén destino', obligatoria: true, alias: ['destino'] },
    { campo: 'fecha', titulo: 'Fecha', obligatoria: true, alias: ['fecha solicitud', 'fecha de solicitud'] },
    OBSERVACION, PRODUCTO, UNIDAD, CANTIDAD,
  ],
  ayudas: () => Promise.all([hojaAlmacenes(), hojaProductos(), hojaUnidades()]),
  importar: importarAlmacen('/solicitudes-traslado'),
}

export const importarConteos = {
  titulo: 'conteos de inventario',
  singular: 'producto contado',
  plural: 'productos contados',
  nota: 'Los conteos van a la toma abierta del almacén; si no hay una, se abre. El stock se ajusta recién al cerrar la toma. Escriba la cantidad en la unidad de cada producto.',
  columnas: [
    { campo: 'almacen', titulo: 'Almacén', obligatoria: true },
    PRODUCTO,
    { campo: 'cantidad', titulo: 'Cantidad contada', obligatoria: true, alias: ['cantidad', 'stock contado', 'contado'] },
    OBSERVACION,
  ],
  ayudas: () => Promise.all([hojaAlmacenes(), hojaProductos()]),
  importar: importarAlmacen('/tomas-inventario'),
}
