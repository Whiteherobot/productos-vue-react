import { describe, it, expect, beforeEach, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import App from "../src/App.vue";
import { crearRepositorioLocal } from "compartido/datos";

function memoria() {
  const datos = new Map();
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
}

async function abrir(repo = crearRepositorioLocal(memoria())) {
  const app = mount(App, { props: { crearRepositorio: async () => repo } });
  await flushPromises();
  const fila = (texto) => app.findAll("tbody tr").find((tr) => tr.text().includes(texto));
  const campo = (etiqueta) => app.findAll("label").find((l) => l.find("span").text() === etiqueta).find("input");
  const boton = (texto, dentro = app) => dentro.findAll("button").find((b) => b.text() === texto);
  const nombres = () => app.findAll("tbody tr td:first-child").map((td) => td.text());
  return { app, repo, fila, campo, boton, nombres };
}

beforeEach(() => {
  vi.stubGlobal("confirm", vi.fn(() => true));
});

describe("app de Vue", () => {
  it("lista los productos ordenados con el resumen del inventario", async () => {
    const { app, nombres } = await abrir();
    expect(nombres()[0]).toBe("Azúcar morena 1 kg");
    expect(app.findAll(".dato strong").map((d) => d.text())).toEqual(["6", "$218,25", "2", "1"]);
    expect(app.text()).toContain("Guardando en: Datos locales");
  });

  it("agrega un producto con precio y stock", async () => {
    const { app, campo, boton, fila, repo } = await abrir();
    await campo("Nombre").setValue("Té verde 20 sobres");
    await campo("Precio (USD)").setValue("2,75");
    await campo("Stock").setValue("12");
    await boton("Agregar").trigger("submit");
    await flushPromises();

    expect(fila("Té verde").text()).toContain("$2,75");
    expect(app.find(".mensaje").text()).toBe("Té verde 20 sobres agregado.");
    expect((await repo.listar()).find((p) => p.nombre === "Té verde 20 sobres")).toMatchObject({ precio: 2.75, stock: 12 });
  });

  it("muestra los errores de cada campo y no guarda", async () => {
    const { app, campo, repo } = await abrir();
    const agregar = vi.spyOn(repo, "agregar");
    await campo("Nombre").setValue("café MOLIDO 500 g");
    await campo("Precio (USD)").setValue("2.555");
    await campo("Stock").setValue("-1");
    await app.find("form").trigger("submit");

    expect(app.findAll("small.error").map((e) => e.text())).toHaveLength(3);
    expect(agregar).not.toHaveBeenCalled();
  });

  it("edita precio y stock, no solo el nombre", async () => {
    const { campo, boton, fila } = await abrir();
    await boton("Editar", fila("Queso fresco")).trigger("click");
    expect(campo("Precio (USD)").element.value).toBe("3.8");
    await campo("Precio (USD)").setValue("4.10");
    await campo("Stock").setValue("15");
    await boton("Actualizar").trigger("submit");
    await flushPromises();

    expect(fila("Queso fresco").text()).toContain("$4,10");
    expect(fila("Queso fresco").find(".cantidad").text()).toBe("15");
  });

  it("los botones + y - mueven el stock y avisan al agotarse", async () => {
    const { fila } = await abrir();
    const leche = () => fila("Leche entera");
    for (let i = 0; i < 4; i++) {
      await leche().find('[aria-label="Sacar una unidad de Leche entera 1 L"]').trigger("click");
      await flushPromises();
    }
    expect(leche().find(".aviso").text()).toBe("agotado");
    expect(leche().find('[aria-label^="Sacar"]').attributes("disabled")).toBeDefined();
  });

  it("busca y borra con confirmación", async () => {
    const { app, boton, fila, nombres } = await abrir();
    await app.find('input[type="search"]').setValue("pan");
    expect(nombres()).toEqual(["Pan de yuca (6 u.)"]);

    confirm.mockReturnValueOnce(false);
    await boton("Borrar", fila("Pan de yuca")).trigger("click");
    await flushPromises();
    expect(nombres()).toHaveLength(1);

    await boton("Borrar", fila("Pan de yuca")).trigger("click");
    await flushPromises();
    expect(app.text()).toContain("Ningún producto coincide");
  });
});
