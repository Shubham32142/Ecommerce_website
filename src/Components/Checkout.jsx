import { useEffect, useState } from "react";
import { useSearchParams, Link, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearCart } from "./cartSlice";
export default function Checkout() {
  const [params] = useSearchParams(),
    session = params.get("session"),
    dispatch = useDispatch();
  const items = useSelector((s) => s.cart.items);
  const [message, set] = useState("Confirming your payment…");
  useEffect(() => {
    if (!session) return;
    let stopped = false,
      timer,
      attempts = 0;
    async function check() {
      try {
        const r = await fetch("/api/orders/" + encodeURIComponent(session));
        if (!r.ok) throw Error();
        const { status } = await r.json();
        if (stopped) return;
        if (status === "paid") {
          set("Payment confirmed. Thank you!");
          if (sessionStorage.getItem(session) === JSON.stringify(items))
            dispatch(clearCart());
          sessionStorage.removeItem(session);
        } else if (++attempts < 15) timer = setTimeout(check, 2000);
        else
          set("Payment still pending. Refresh this page later to check again.");
      } catch {
        if (!stopped)
          set(
            "Unable to verify payment. Check your receipt before trying again.",
          );
      }
    }
    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [session, dispatch, items]);
  return session ? (
    <section>
      <h2 role="status">{message}</h2>
      <Link to="/">Back to shop →</Link>
    </section>
  ) : (
    <Navigate replace to="/cart" />
  );
}
