import {
  Link,
  useSearchParams,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useSelector } from "react-redux";
import { Icon } from "./UI";
export default function Header() {
  const [params] = useSearchParams(),
    navigate = useNavigate(),
    { pathname } = useLocation();
  const count = useSelector((s) =>
    s.cart.items.reduce((n, i) => n + i.quantity, 0),
  );
  return (
    <header>
      <Link className="brand" to="/">
        <Icon name="globe" />
        ShoppyGlobe
      </Link>
      <nav>
        <Link
          className={pathname === "/" && !params.size ? "active" : ""}
          to="/"
        >
          Shop
        </Link>
        <Link to="/?sort=new">New arrivals</Link>
        <Link to="/aboutus">About us</Link>
      </nav>
      <label className="search">
        <Icon name="search" />
        <input
          type="search"
          aria-label="Search products"
          placeholder="Search products"
          value={params.get("q") || ""}
          onChange={(e) =>
            navigate(
              e.target.value
                ? "/?q=" + encodeURIComponent(e.target.value)
                : "/",
              { replace: true },
            )
          }
        />
      </label>
      <Link aria-label="Saved products" to="/?saved=1">
        <Icon name="heart" filled={params.has("saved")} />
      </Link>
      <Link aria-label={"Shopping bag, " + count + " items"} to="/cart">
        <Icon name="bag" />
        <b aria-live="polite">{count}</b>
      </Link>
    </header>
  );
}
