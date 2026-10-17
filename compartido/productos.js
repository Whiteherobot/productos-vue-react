// Reglas de los productos, compartidas por la app de Vue y la de React para
// que las dos validen y muestren lo mismo.

export const STOCK_BAJO = 5;
export const PRECIO_MAXIMO = 100000;

const FORMATO_PRECIO = /^\d+([.,]\d{1,2})?$/;
const FORMATO_STOCK = /^\d+$/;

const moneda = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });

/**
 * Lee lo que llega del formulario (texto) y devuelve el producto listo para
 * guardar y los errores por campo. `id` es el del producto que se edita.
 */
export function leerFormulario(datos, existentes = [], id = null) {
  const nombre = String(datos.nombre ?? "").trim().replace(/\s+/g, " ");
  const precioTexto = String(datos.precio ?? "").trim();
  const stockTexto = String(datos.stock ?? "").trim();
  const errores = {};

  if (nombre.length < 2) {
    errores.nombre = "El nombre debe tener al menos 2 caracteres.";
  } else if (existentes.some((p) => p.id !== id && p.nombre.toLowerCase() === nombre.toLowerCase())) {
    errores.nombre = `Ya existe un producto llamado "${nombre}".`;
  }

  const precio = Number(precioTexto.replace(",", "."));
  if (!FORMATO_PRECIO.test(precioTexto)) {
    errores.precio = "Escriba el precio con hasta dos decimales (por ejemplo 2.50).";
  } else if (precio <= 0 || precio > PRECIO_MAXIMO) {
    errores.precio = `El precio debe estar entre 0.01 y ${PRECIO_MAXIMO}.`;
  }

  if (!FORMATO_STOCK.test(stockTexto)) errores.stock = "El stock es un número entero, 0 o más.";

  return { producto: { nombre, precio, stock: Number(stockTexto) }, errores };
}

/** "agotado", "bajo" o "normal", para marcar la fila. */
export function estadoStock(stock) {
  if (stock === 0) return "agotado";
  return stock <= STOCK_BAJO ? "bajo" : "normal";
}

/** Nuevo stock después de una entrada (+) o una salida (-). */
export function ajustarStock(producto, cantidad) {
  const nuevo = producto.stock + cantidad;
  if (nuevo < 0) throw new Error(`Solo quedan ${producto.stock} unidades de ${producto.nombre}.`);
  return nuevo;
}

/** Valor del inventario: suma de precio por stock, en centavos para no arrastrar errores de coma flotante. */
export function valorInventario(productos) {
  return productos.reduce((total, p) => total + Math.round(p.precio * 100) * p.stock, 0) / 100;
}

export function ordenar(productos) {
  return [...productos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export function filtrar(productos, texto) {
  const buscado = texto.trim().toLowerCase();
  return productos.filter((p) => p.nombre.toLowerCase().includes(buscado));
}

export function formatoPrecio(valor) {
  return moneda.format(valor);
}
