import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { change } from "./cartSlice";
import { Photo, Price, Icon } from "./UI";
import { useState } from "react";
export default function Cart() {
  const items = useSelector((s) => s.cart.items),
    dispatch = useDispatch(),
    { products } = useOutletContext();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [params] = useSearchParams();
  const lines = items.map((i) => ({
    ...i,
    p: products.find((p) => p._id === i.id),
  }));
  const total = lines.reduce(
    (sum, i) => sum + Math.round((i.p?.price || 0) * 100) * i.quantity,
    0,
  );
  async function pay() {
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const result = await res.json();
      if (!res.ok || !result.url) {
        setError(result.message || "Checkout unavailable.");
        setBusy(false);
        return;
      }
      sessionStorage.setItem(result.id, JSON.stringify(items));
      location.assign(result.url);
    } catch {
      setBusy(false);
      setError("Checkout unavailable. Please try again.");
    }
  }
  return (
    <section>
      <Link to="/">← Continue shopping</Link>
      <h1>Shopping bag</h1>
      {params.has("cancelled") && <p>Checkout canceled. Your bag is saved.</p>}
      {!items.length ? (
        <p>Your bag is empty.</p>
      ) : (
        <>
          {lines.map(({ id, p, quantity }) => (
            <div className="line" key={id}>
              {p && <Photo p={p} />}
              <div>
                {p?.title || "Unavailable"}
                <button
                  className="remove"
                  disabled={busy}
                  onClick={() => dispatch(change({ id, by: -quantity }))}
                >
                  Remove
                </button>
              </div>
              <div className="row">
                <button
                  aria-label="Decrease quantity"
                  disabled={busy}
                  onClick={() => dispatch(change({ id, by: -1 }))}
                >
                  −
                </button>
                {quantity}
                <button
                  aria-label="Increase quantity"
                  disabled={busy || quantity === 99}
                  onClick={() => dispatch(change({ id, by: 1 }))}
                >
                  +
                </button>
              </div>
              {p && <Price value={p.price * quantity} />}
            </div>
          ))}
          <div className="bar">
            <h2>Subtotal</h2>
            <Price value={total / 100} />
          </div>
          <button
            className="primary"
            disabled={busy || lines.some((i) => !i.p)}
            onClick={pay}
          >
            {busy ? "Opening checkout…" : "Checkout with Stripe"}
            <Icon name="arrow" />
          </button>
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </section>
  );
}
