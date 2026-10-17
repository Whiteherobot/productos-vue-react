// Dónde se guardan los productos. Con la configuración de Firebase en el .env
// de la raíz, las dos apps trabajan sobre la misma colección "products" de
// Firestore (como en el examen); sin ella, cada una usa su localStorage.

const CLAVE = "productos";

export const PRODUCTOS_EJEMPLO = [
  { nombre: "Café molido 500 g", precio: 6.5, stock: 18 },
  { nombre: "Azúcar morena 1 kg", precio: 1.35, stock: 40 },
  { nombre: "Leche entera 1 L", precio: 1.05, stock: 4 },
  { nombre: "Pan de yuca (6 u.)", precio: 2.4, stock: 0 },
  { nombre: "Queso fresco 500 g", precio: 3.8, stock: 9 },
  { nombre: "Chocolate de taza 250 g", precio: 2.95, stock: 3 },
];

export function crearRepositorioLocal(storage = globalThis.localStorage) {
  const leer = () => {
    const guardado = storage.getItem(CLAVE);
    if (guardado) return JSON.parse(guardado);
    const inicial = PRODUCTOS_EJEMPLO.map((p, i) => ({ ...p, id: `ejemplo-${i + 1}` }));
    storage.setItem(CLAVE, JSON.stringify(inicial));
    return inicial;
  };
  const escribir = (lista) => storage.setItem(CLAVE, JSON.stringify(lista));

  return {
    nombre: "Datos locales (este navegador)",
    async listar() {
      return leer();
    },
    async agregar(datos) {
      const producto = { ...datos, id: crypto.randomUUID() };
      escribir([...leer(), producto]);
      return producto;
    },
    async actualizar(id, datos) {
      const lista = leer();
      const i = lista.findIndex((p) => p.id === id);
      if (i < 0) throw new Error("El producto ya no existe.");
      lista[i] = { ...lista[i], ...datos, id };
      escribir(lista);
    },
    async eliminar(id) {
      escribir(leer().filter((p) => p.id !== id));
    },
  };
}

export async function crearRepositorioFirestore(config) {
  const { initializeApp } = await import("firebase/app");
  const { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc } = await import("firebase/firestore");
  const db = getFirestore(initializeApp(config));
  const coleccion = collection(db, "products");

  return {
    nombre: `Firestore (${config.projectId})`,
    async listar() {
      const datos = await getDocs(coleccion);
      return datos.docs.map((d) => ({ ...d.data(), id: d.id }));
    },
    async agregar(datos) {
      const ref = await addDoc(coleccion, datos);
      return { ...datos, id: ref.id };
    },
    async actualizar(id, datos) {
      await updateDoc(doc(coleccion, id), datos);
    },
    async eliminar(id) {
      await deleteDoc(doc(coleccion, id));
    },
  };
}

/** Elige el repositorio según las variables VITE_FIREBASE_* de import.meta.env. */
export function crearRepositorio(env) {
  if (!env.VITE_FIREBASE_PROJECT_ID) return Promise.resolve(crearRepositorioLocal());
  return crearRepositorioFirestore({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });
}
