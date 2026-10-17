import { useMemo, useState } from "react";
import { crearRepositorio as crearRepositorioCompartido } from "compartido/datos";
import { estadoStock, filtrar, formatoPrecio, leerFormulario, ordenar, valorInventario } from "compartido/productos";
import { useProductos } from "./useProductos";

const crearPorDefecto = () => crearRepositorioCompartido(import.meta.env);
const VACIO = { nombre: "", precio: "", stock: "" };

export default function App({ crearRepositorio = crearPorDefecto }) {
  const { productos, cargando, errorCarga, origen, guardar, mover, borrar } = useProductos(crearRepositorio);
  const [form, setForm] = useState(VACIO);
  const [editId, setEditId] = useState(null);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");

  const visibles = useMemo(() => ordenar(filtrar(productos, busqueda)), [productos, busqueda]);
  const bajos = productos.filter((p) => estadoStock(p.stock) === "bajo").length;
  const agotados = productos.filter((p) => p.stock === 0).length;

  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const limpiar = () => {
    setForm(VACIO);
    setEditId(null);
    setErrores({});
  };

  const enviar = async (e) => {
    e.preventDefault();
    setMensaje("");
    setError("");
    const { producto, errores: encontrados } = leerFormulario(form, productos, editId);
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;
    try {
      await guardar(producto, editId);
      setMensaje(`${producto.nombre} ${editId ? "actualizado" : "agregado"}.`);
      limpiar();
    } catch (err) {
      setError(`No se pudo guardar: ${err.message}`);
    }
  };

  const editar = (p) => {
    setEditId(p.id);
    setForm({ nombre: p.nombre, precio: String(p.precio), stock: String(p.stock) });
    setErrores({});
    setMensaje("");
  };

  const moverStock = async (p, cantidad) => {
    setError("");
    try {
      await mover(p, cantidad);
    } catch (err) {
      setError(err.message);
    }
  };

  const borrarProducto = async (p) => {
    if (!window.confirm(`¿Borrar ${p.nombre}?`)) return;
    setMensaje("");
    try {
      await borrar(p.id);
      if (editId === p.id) limpiar();
      setMensaje(`${p.nombre} borrado.`);
    } catch (err) {
      setError(`No se pudo borrar: ${err.message}`);
    }
  };

  const campo = (nombre, etiqueta, props) => (
    <label className="campo">
      <span>{etiqueta}</span>
      <input value={form[nombre]} onChange={cambiar(nombre)} {...props} />
      {errores[nombre] && <small className="error">{errores[nombre]}</small>}
    </label>
  );

  return (
    <div className="app">
      <header>
        <h1>Productos</h1>
        <span className="marco">React</span>
        {origen && <p className="origen">Guardando en: {origen}</p>}
      </header>

      {cargando ? (
        <p className="vacio">Cargando productos...</p>
      ) : (
        <>
          <div className="resumen">
            <div className="dato">
              <strong>{productos.length}</strong>
              <span>productos</span>
            </div>
            <div className="dato">
              <strong>{formatoPrecio(valorInventario(productos))}</strong>
              <span>valor del inventario</span>
            </div>
            <div className="dato">
              <strong>{bajos}</strong>
              <span>con stock bajo</span>
            </div>
            <div className="dato">
              <strong>{agotados}</strong>
              <span>agotados</span>
            </div>
          </div>

          <form className="formulario" onSubmit={enviar} noValidate>
            <h2>{editId ? "Editar producto" : "Nuevo producto"}</h2>
            <div className="campos">
              {campo("nombre", "Nombre", { placeholder: "Café molido 500 g" })}
              {campo("precio", "Precio (USD)", { placeholder: "6.50", inputMode: "decimal" })}
              {campo("stock", "Stock", { placeholder: "10", inputMode: "numeric" })}
              <div className="botones">
                <button type="submit" className="principal">
                  {editId ? "Actualizar" : "Agregar"}
                </button>
                {editId && (
                  <button type="button" onClick={limpiar}>
                    Cancelar
                  </button>
                )}
              </div>
            </div>
            {mensaje && <p className="mensaje">{mensaje}</p>}
          </form>

          {(error || errorCarga) && (
            <p className="error" role="alert">
              {error || errorCarga}
            </p>
          )}

          <input
            type="search"
            className="buscar"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar producto"
            aria-label="Buscar"
          />
          {visibles.length ? (
            <div className="tabla">
              <table>
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th className="numero">Precio</th>
                    <th>Stock</th>
                    <th className="numero">Subtotal</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((p) => (
                    <tr key={p.id}>
                      <td>{p.nombre}</td>
                      <td className="numero">{formatoPrecio(p.precio)}</td>
                      <td>
                        <span className="stock">
                          <button
                            type="button"
                            disabled={p.stock === 0}
                            aria-label={`Sacar una unidad de ${p.nombre}`}
                            onClick={() => moverStock(p, -1)}
                          >
                            −
                          </button>
                          <span className="cantidad">{p.stock}</span>
                          <button type="button" aria-label={`Sumar una unidad de ${p.nombre}`} onClick={() => moverStock(p, 1)}>
                            +
                          </button>
                          {estadoStock(p.stock) !== "normal" && (
                            <span className={`aviso ${estadoStock(p.stock)}`}>{estadoStock(p.stock)}</span>
                          )}
                        </span>
                      </td>
                      <td className="numero">{formatoPrecio(p.precio * p.stock)}</td>
                      <td className="acciones">
                        <button type="button" onClick={() => editar(p)}>
                          Editar
                        </button>
                        <button type="button" className="peligro" onClick={() => borrarProducto(p)}>
                          Borrar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="vacio">{busqueda ? "Ningún producto coincide con la búsqueda." : "Todavía no hay productos."}</p>
          )}
        </>
      )}
    </div>
  );
}
