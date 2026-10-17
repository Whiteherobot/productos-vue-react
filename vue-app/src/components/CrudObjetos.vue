<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import {
  ajustarStock,
  estadoStock,
  filtrar,
  formatoPrecio,
  leerFormulario,
  ordenar,
  valorInventario,
} from "compartido/productos";

const props = defineProps({ crearRepositorio: { type: Function, required: true } });

const productos = ref([]);
const origen = ref("");
const cargando = ref(true);
const error = ref("");
const mensaje = ref("");
const busqueda = ref("");
const editId = ref(null);
const form = reactive({ nombre: "", precio: "", stock: "" });
const errores = ref({});
let repo = null;

const visibles = computed(() => ordenar(filtrar(productos.value, busqueda.value)));
const resumen = computed(() => ({
  total: productos.value.length,
  valor: formatoPrecio(valorInventario(productos.value)),
  bajos: productos.value.filter((p) => estadoStock(p.stock) === "bajo").length,
  agotados: productos.value.filter((p) => p.stock === 0).length,
}));

onMounted(async () => {
  try {
    repo = await props.crearRepositorio();
    origen.value = repo.nombre;
    productos.value = await repo.listar();
  } catch (e) {
    error.value = `Error al cargar los productos: ${e.message}`;
  } finally {
    cargando.value = false;
  }
});

function limpiar() {
  Object.assign(form, { nombre: "", precio: "", stock: "" });
  editId.value = null;
  errores.value = {};
}

async function guardar() {
  mensaje.value = "";
  error.value = "";
  const { producto, errores: encontrados } = leerFormulario(form, productos.value, editId.value);
  errores.value = encontrados;
  if (Object.keys(encontrados).length) return;
  try {
    if (editId.value) {
      const id = editId.value;
      await repo.actualizar(id, producto);
      productos.value = productos.value.map((p) => (p.id === id ? { ...producto, id } : p));
      mensaje.value = `${producto.nombre} actualizado.`;
    } else {
      productos.value = [...productos.value, await repo.agregar(producto)];
      mensaje.value = `${producto.nombre} agregado.`;
    }
    limpiar();
  } catch (e) {
    error.value = `No se pudo guardar: ${e.message}`;
  }
}

function editar(p) {
  editId.value = p.id;
  Object.assign(form, { nombre: p.nombre, precio: String(p.precio), stock: String(p.stock) });
  errores.value = {};
  mensaje.value = "";
}

async function mover(p, cantidad) {
  error.value = "";
  try {
    const stock = ajustarStock(p, cantidad);
    await repo.actualizar(p.id, { stock });
    productos.value = productos.value.map((x) => (x.id === p.id ? { ...x, stock } : x));
  } catch (e) {
    error.value = e.message;
  }
}

async function borrar(p) {
  if (!confirm(`¿Borrar ${p.nombre}?`)) return;
  mensaje.value = "";
  try {
    await repo.eliminar(p.id);
    productos.value = productos.value.filter((x) => x.id !== p.id);
    if (editId.value === p.id) limpiar();
    mensaje.value = `${p.nombre} borrado.`;
  } catch (e) {
    error.value = `No se pudo borrar: ${e.message}`;
  }
}
</script>

<template>
  <div class="app">
    <header>
      <h1>Productos</h1>
      <span class="marco">Vue</span>
      <p v-if="origen" class="origen">Guardando en: {{ origen }}</p>
    </header>

    <p v-if="cargando" class="vacio">Cargando productos...</p>
    <template v-else>
      <div class="resumen">
        <div class="dato"><strong>{{ resumen.total }}</strong><span>productos</span></div>
        <div class="dato"><strong>{{ resumen.valor }}</strong><span>valor del inventario</span></div>
        <div class="dato"><strong>{{ resumen.bajos }}</strong><span>con stock bajo</span></div>
        <div class="dato"><strong>{{ resumen.agotados }}</strong><span>agotados</span></div>
      </div>

      <form class="formulario" novalidate @submit.prevent="guardar">
        <h2>{{ editId ? "Editar producto" : "Nuevo producto" }}</h2>
        <div class="campos">
          <label class="campo">
            <span>Nombre</span>
            <input v-model="form.nombre" placeholder="Café molido 500 g" />
            <small v-if="errores.nombre" class="error">{{ errores.nombre }}</small>
          </label>
          <label class="campo">
            <span>Precio (USD)</span>
            <input v-model="form.precio" inputmode="decimal" placeholder="6.50" />
            <small v-if="errores.precio" class="error">{{ errores.precio }}</small>
          </label>
          <label class="campo">
            <span>Stock</span>
            <input v-model="form.stock" inputmode="numeric" placeholder="10" />
            <small v-if="errores.stock" class="error">{{ errores.stock }}</small>
          </label>
          <div class="botones">
            <button type="submit" class="principal">{{ editId ? "Actualizar" : "Agregar" }}</button>
            <button v-if="editId" type="button" @click="limpiar">Cancelar</button>
          </div>
        </div>
        <p v-if="mensaje" class="mensaje">{{ mensaje }}</p>
      </form>

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <input v-model="busqueda" type="search" class="buscar" placeholder="Buscar producto" aria-label="Buscar" />
      <div v-if="visibles.length" class="tabla">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th class="numero">Precio</th>
              <th>Stock</th>
              <th class="numero">Subtotal</th>
              <th aria-label="Acciones"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in visibles" :key="p.id">
              <td>{{ p.nombre }}</td>
              <td class="numero">{{ formatoPrecio(p.precio) }}</td>
              <td>
                <span class="stock">
                  <button type="button" :disabled="p.stock === 0" :aria-label="`Sacar una unidad de ${p.nombre}`" @click="mover(p, -1)">−</button>
                  <span class="cantidad">{{ p.stock }}</span>
                  <button type="button" :aria-label="`Sumar una unidad de ${p.nombre}`" @click="mover(p, 1)">+</button>
                  <span v-if="estadoStock(p.stock) !== 'normal'" class="aviso" :class="estadoStock(p.stock)">{{ estadoStock(p.stock) }}</span>
                </span>
              </td>
              <td class="numero">{{ formatoPrecio(p.precio * p.stock) }}</td>
              <td class="acciones">
                <button type="button" @click="editar(p)">Editar</button>
                <button type="button" class="peligro" @click="borrar(p)">Borrar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="vacio">{{ busqueda ? "Ningún producto coincide con la búsqueda." : "Todavía no hay productos." }}</p>
    </template>
  </div>
</template>
