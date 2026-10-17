import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, within, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../src/App";
import { crearRepositorioLocal } from "compartido/datos";

function memoria() {
  const datos = new Map();
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
}

async function abrir(repo = crearRepositorioLocal(memoria())) {
  const crear = async () => repo;
  render(<App crearRepositorio={crear} />);
  await screen.findByRole("table");
  return { repo, user: userEvent.setup() };
}

const fila = (texto) => screen.getByText(texto, { exact: false, selector: "td" }).closest("tr");
const nombres = () => screen.queryAllByRole("row").slice(1).map((tr) => within(tr).getAllByRole("cell")[0].textContent);

beforeEach(() => {
  vi.stubGlobal("confirm", vi.fn(() => true));
});
afterEach(cleanup);

describe("app de React", () => {
  it("lista los productos ordenados con el resumen del inventario", async () => {
    await abrir();
    expect(nombres()[0]).toBe("Azúcar morena 1 kg");
    expect([...document.querySelectorAll(".dato strong")].map((d) => d.textContent)).toEqual(["6", "$218,25", "2", "1"]);
  });

  it("agrega un producto con precio y stock", async () => {
    const { user, repo } = await abrir();
    await user.type(screen.getByLabelText("Nombre"), "Té verde 20 sobres");
    await user.type(screen.getByLabelText("Precio (USD)"), "2,75");
    await user.type(screen.getByLabelText("Stock"), "12");
    await user.click(screen.getByRole("button", { name: "Agregar" }));

    expect(within(fila("Té verde")).getByText("$2,75")).toBeTruthy();
    expect(screen.getByText("Té verde 20 sobres agregado.")).toBeTruthy();
    expect((await repo.listar()).find((p) => p.nombre === "Té verde 20 sobres")).toMatchObject({ precio: 2.75, stock: 12 });
  });

  it("muestra los errores de cada campo y no guarda", async () => {
    const { user, repo } = await abrir();
    const agregar = vi.spyOn(repo, "agregar");
    await user.type(screen.getByLabelText("Nombre"), "café MOLIDO 500 g");
    await user.type(screen.getByLabelText("Precio (USD)"), "2.555");
    await user.type(screen.getByLabelText("Stock"), "-1");
    await user.click(screen.getByRole("button", { name: "Agregar" }));

    expect(document.querySelectorAll("small.error")).toHaveLength(3);
    expect(agregar).not.toHaveBeenCalled();
  });

  it("edita precio y stock, no solo el nombre", async () => {
    const { user } = await abrir();
    await user.click(within(fila("Queso fresco")).getByRole("button", { name: "Editar" }));
    expect(screen.getByLabelText("Precio (USD)").value).toBe("3.8");
    await user.clear(screen.getByLabelText("Precio (USD)"));
    await user.type(screen.getByLabelText("Precio (USD)"), "4.10");
    await user.clear(screen.getByLabelText("Stock"));
    await user.type(screen.getByLabelText("Stock"), "15");
    await user.click(screen.getByRole("button", { name: "Actualizar" }));

    expect(within(fila("Queso fresco")).getByText("$4,10")).toBeTruthy();
    expect(within(fila("Queso fresco")).getByText("15")).toBeTruthy();
  });

  it("los botones + y - mueven el stock y avisan al agotarse", async () => {
    const { user } = await abrir();
    const sacar = () => screen.getByRole("button", { name: "Sacar una unidad de Leche entera 1 L" });
    for (let i = 0; i < 4; i++) await user.click(sacar());
    expect(within(fila("Leche entera")).getByText("agotado")).toBeTruthy();
    expect(sacar().disabled).toBe(true);
  });

  it("busca y borra con confirmación", async () => {
    const { user } = await abrir();
    await user.type(screen.getByLabelText("Buscar"), "pan");
    expect(nombres()).toEqual(["Pan de yuca (6 u.)"]);

    confirm.mockReturnValueOnce(false);
    await user.click(within(fila("Pan de yuca")).getByRole("button", { name: "Borrar" }));
    expect(nombres()).toHaveLength(1);

    await user.click(within(fila("Pan de yuca")).getByRole("button", { name: "Borrar" }));
    expect(screen.getByText("Ningún producto coincide con la búsqueda.")).toBeTruthy();
  });
});
