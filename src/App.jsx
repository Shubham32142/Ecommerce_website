import { Link, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Header from "./Components/Header";
import useProducts from "./Components/useProducts";
export default function App() {
  const state = useProducts();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        {state.loading ? (
          <p role="status">Loading collection…</p>
        ) : state.error ? (
          <section>
            <h2>We couldn’t load the store.</h2>
            <button className="primary" onClick={() => location.reload()}>
              Retry
            </button>
          </section>
        ) : (
          <Outlet context={state} />
        )}
      </main>
      <footer>
        <Link to="/">ShoppyGlobe</Link>
        <Link to="/aboutus">About us</Link>
        <Link to="/contact">Contact</Link>
      </footer>
    </>
  );
}
