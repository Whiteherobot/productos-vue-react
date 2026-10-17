import { describe, it, expect, beforeEach } from "vitest";
import { crearRepositorio, crearRepositorioLocal, PRODUCTOS_EJEMPLO } from "../datos.js";
import { leerFormulario } from "../productos.js";

describe("repositorio local", () => {
  let storage;
  beforeEach(() => {
    const datos = new Map();
    storage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
  });

  it("los productos de ejemplo cumplen las reglas", async () => {
    const lista = await crearRepositorioLocal(storage).listar();
    expect(lista).toHaveLength(PRODUCTOS_EJEMPLO.length);
    for (const p of lista) {
      const { errores } = leerFormulario({ ...p, precio: String(p.precio), stock: String(p.stock) }, lista, p.id);
      expect(errores).toEqual({});
    }
  });

  it("agrega, actualiza y elimina, y lo guarda entre sesiones", async () => {
    const repo = crearRepositorioLocal(storage);
    const nuevo = await repo.agregar({ nombre: "Té verde", precio: 2, stock: 10 });
    await repo.actualizar(nuevo.id, { stock: 7 });
    await repo.eliminar("ejemplo-1");

    const otraSesion = await crearRepositorioLocal(storage).listar();
    expect(otraSesion.find((p) => p.id === nuevo.id)).toEqual({ ...nuevo, stock: 7 });
    expect(otraSesion.some((p) => p.id === "ejemplo-1")).toBe(false);
  });

  it("actualizar algo que ya no existe es un error", async () => {
    await expect(crearRepositorioLocal(storage).actualizar("nada", {})).rejects.toThrow("ya no existe");
  });

  it("sin configuración de Firebase usa el navegador", async () => {
    globalThis.localStorage = storage;
    expect((await crearRepositorio({})).nombre).toMatch(/locales/);
    delete globalThis.localStorage;
  });
});
