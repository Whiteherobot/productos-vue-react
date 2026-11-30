# productos-vue-react

[![CI](https://github.com/Whiteherobot/productos-vue-react/actions/workflows/ci.yml/badge.svg)](https://github.com/Whiteherobot/productos-vue-react/actions/workflows/ci.yml)

El mismo CRUD de productos (nombre, precio y stock) hecho dos veces, en Vue y en
React, sobre los mismos datos. Prueba 1 de desarrollo web (mayo de 2025), hecha
en pareja: con Firestore configurado, lo que se agrega en una app aparece en la
otra.

| Vue | React |
|---|---|
| ![App de Vue](docs/vue.png) | ![App de React](docs/react.png) |

- Agregar, editar y borrar productos; el precio admite hasta dos decimales (con
  punto o coma) y el stock es un entero.
- Botones + y - para registrar entradas y salidas sin abrir el formulario; no
  deja sacar más unidades de las que hay.
- Aviso de stock bajo (5 o menos) y agotado, búsqueda por nombre y resumen con
  el valor del inventario.

## Estructura

```
compartido/   reglas de productos, datos (localStorage o Firestore) y estilos
vue-app/      app de Vue 3 (Vite)
react-app/    app de React 19 (Vite)
```

Las dos apps importan `compartido`, así que validan, calculan y se ven igual.
Las pruebas de cada app repiten los mismos casos.

## Uso

```bash
npm install          # instala las tres partes (workspaces de npm)
npm run dev:vue      # http://localhost:5173
npm run dev:react    # http://localhost:5174
npm test
npm run build
```

Sin configuración, cada app guarda en el `localStorage` de su navegador con
productos de ejemplo. Para que compartan los datos, copiar `.env.example` como
`.env` en la raíz y completar los datos del proyecto de Firebase: las dos apps
usan la colección `products`, y `firestore.rules` solo acepta documentos con
la forma de un producto.

## De dónde sale

Al terminar la prueba ninguna de las dos apps funcionaba del todo: la de Vue
no compilaba porque importaba un `Login.vue` que nunca se subió, su tabla solo
mostraba el nombre y la consulta traía 3 productos (`limit(3)`); la de React
tenía los campos de precio y stock pero no mostraba ninguna tabla, validaba con
`&` en lugar de `&&` y al editar solo cambiaba el nombre. En 2026 se unificaron
las reglas en `compartido/`, se pasó React de Create React App a Vite y se
agregaron el control de stock, las pruebas y CI. El repo se llamaba
`PruebaWeb1_Michael_Lata`.

## Autores

- Michael Lata ([@Whiteherobot](https://github.com/Whiteherobot))
- [@Davesoo](https://github.com/Davesoo)

Licencia MIT.

## Licencia

MIT. Ver [LICENSE](LICENSE).
