import { describe, it, expect } from "vitest";
import { ajustarStock, estadoStock, filtrar, formatoPrecio, leerFormulario, ordenar, valorInventario } from "../productos.js";

describe("leerFormulario", () => {
  it("convierte el texto del formulario en un producto", () => {
    const { producto, errores } = leerFormulario({ nombre: "  Café   molido ", precio: "4,25", stock: "12" });
    expect(errores).toEqual({});
    expect(producto).toEqual({ nombre: "Café molido", precio: 4.25, stock: 12 });
  });

  it.each(["", "abc", "-1", "2.555", "0", "100000.01"])("rechaza el precio %j", (precio) => {
    expect(leerFormulario({ nombre: "Té", precio, stock: "1" }).errores.precio).toBeDefined();
  });

  it.each(["", "-3", "2.5", "diez"])("rechaza el stock %j", (stock) => {
    expect(leerFormulario({ nombre: "Té", precio: "1", stock }).errores.stock).toBeDefined();
  });

  it("acepta stock 0 y no deja repetir nombres, salvo el propio al editar", () => {
    const existentes = [{ id: "a", nombre: "Azúcar", precio: 1, stock: 3 }];
    expect(leerFormulario({ nombre: "azúcar", precio: "1", stock: "0" }, existentes).errores.nombre).toMatch(/Ya existe/);
    expect(leerFormulario({ nombre: "Azúcar", precio: "1", stock: "0" }, existentes, "a").errores).toEqual({});
  });
});

describe("stock e inventario", () => {
  it("marca el stock agotado y bajo", () => {
    expect([0, 1, 5, 6].map(estadoStock)).toEqual(["agotado", "bajo", "bajo", "normal"]);
  });

  it("no deja sacar más unidades de las que hay", () => {
    const leche = { nombre: "Leche", precio: 1, stock: 2 };
    expect(ajustarStock(leche, -2)).toBe(0);
    expect(ajustarStock(leche, 10)).toBe(12);
    expect(() => ajustarStock(leche, -3)).toThrow("Solo quedan 2 unidades de Leche.");
  });

  it("suma el valor del inventario sin errores de redondeo", () => {
    expect(valorInventario([{ precio: 0.1, stock: 3 }, { precio: 0.2, stock: 1 }])).toBe(0.5);
  });

  it("ordena, filtra y da formato al precio", () => {
    const lista = [{ nombre: "Pan" }, { nombre: "Arroz" }, { nombre: "Ñame" }, { nombre: "Ojo de bife" }];
    expect(ordenar(lista).map((p) => p.nombre)).toEqual(["Arroz", "Ñame", "Ojo de bife", "Pan"]);
    expect(filtrar(lista, " PA").map((p) => p.nombre)).toEqual(["Pan"]);
    expect(formatoPrecio(1234.5)).toMatch(/1.234,50/);
  });
});
