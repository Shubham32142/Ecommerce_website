import { useEffect, useState } from "react";
export default function useProducts() {
  const [state, set] = useState({ loading: true, products: [] });
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/allProducts", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(({ products }) => {
        if (!Array.isArray(products)) throw Error();
        set({ products });
      })
      .catch(() => {
        if (!controller.signal.aborted) set({ error: true, products: [] });
      });
    return () => controller.abort();
  }, []);
  return state;
}
