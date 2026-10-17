import { useCallback, useEffect, useState } from "react";
import { ajustarStock } from "compartido/productos";

/** Carga los productos del repositorio y expone las operaciones del CRUD. */
export function useProductos(crearRepositorio) {
  const [repo, setRepo] = useState(null);
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  useEffect(() => {
    let vigente = true;
    (async () => {
      try {
        const r = await crearRepositorio();
        const lista = await r.listar();
        if (!vigente) return;
        setRepo(r);
        setProductos(lista);
      } catch (e) {
        if (vigente) setErrorCarga(`Error al cargar los productos: ${e.message}`);
      } finally {
        if (vigente) setCargando(false);
      }
    })();
    return () => {
      vigente = false;
    };
  }, [crearRepositorio]);

  const guardar = useCallback(
    async (producto, id) => {
      if (id) {
        await repo.actualizar(id, producto);
        setProductos((lista) => lista.map((p) => (p.id === id ? { ...producto, id } : p)));
      } else {
        const nuevo = await repo.agregar(producto);
        setProductos((lista) => [...lista, nuevo]);
      }
    },
    [repo]
  );

  const mover = useCallback(
    async (producto, cantidad) => {
      const stock = ajustarStock(producto, cantidad);
      await repo.actualizar(producto.id, { stock });
      setProductos((lista) => lista.map((p) => (p.id === producto.id ? { ...p, stock } : p)));
    },
    [repo]
  );

  const borrar = useCallback(
    async (id) => {
      await repo.eliminar(id);
      setProductos((lista) => lista.filter((p) => p.id !== id));
    },
    [repo]
  );

  return { productos, cargando, errorCarga, origen: repo?.nombre ?? "", guardar, mover, borrar };
}
