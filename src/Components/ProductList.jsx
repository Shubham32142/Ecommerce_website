import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Icon, Photo, Save, Add, Price } from "./UI";
export default function ProductList() {
  const { products } = useOutletContext(),
    saved = useSelector((s) => s.cart.saved);
  const [params, set] = useSearchParams();
  const q = params.get("q") || "",
    category = params.get("category"),
    sort = params.get("sort"),
    favorites = params.has("saved");
  function filter(key, value) {
    const next = new URLSearchParams(params);
    if (key !== "limit") next.delete("limit");
    if (value) next.set(key, value);
    else next.delete(key);
    set(next);
  }
  const list = products.filter(
    (p) =>
      (!favorites || saved.includes(p._id)) &&
      (!category || category === p.category) &&
      (p.title + " " + (p.category || ""))
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  if (sort === "new") list.sort((a, b) => b._id.localeCompare(a._id));
  const categories = [
    ...new Set(products.map((p) => p.category).filter(Boolean)),
  ];
  const limit = Math.max(
    24,
    Math.min(list.length, Number(params.get("limit")) || 24),
  );
  const hero = products.find((p) => p.tile === 0);
  return (
    <>
      {hero && !q && !favorites && sort !== "new" && (
        <div className="hero">
          <small>Audio spotlight</small>
          <h1>
            Sound, in
            <br />
            full color.
          </h1>
          <Link className="primary" to={"/products/" + hero._id}>
            Shop headphones <Icon name="arrow" />
          </Link>
        </div>
      )}
      <div className="bar">
        <h2>
          {favorites
            ? "Saved items"
            : q
              ? "Search results"
              : sort === "new"
                ? "New arrivals"
                : "Shop the collection"}
        </h2>
        <label className="sort">
          <Icon name="sort" />
          <select
            aria-label="Sort products"
            value={sort || ""}
            onChange={(e) => filter("sort", e.target.value)}
          >
            <option value="">Featured</option>
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
      </div>
      <div className="filters">
        {["", ...categories.slice(0, 4)].map((c) => (
          <button
            key={c}
            aria-pressed={(category || "") === c}
            onClick={() => filter("category", c)}
          >
            {c || "All products"}
          </button>
        ))}
        {categories.length > 4 && (
          <select
            aria-label="More categories"
            value={categories.slice(4).includes(category) ? category : ""}
            onChange={(e) => filter("category", e.target.value)}
          >
            <option value="">More categories</option>
            {categories
              .slice(4)
              .sort()
              .map((c) => (
                <option key={c}>{c}</option>
              ))}
          </select>
        )}
      </div>
      <div className="grid">
        {list.slice(0, limit).map((p) => (
          <article key={p._id}>
            <Link to={"/products/" + p._id}>
              <Photo p={p} />
              <h3>{p.title}</h3>
              <Price value={p.price} /> <span>★ {p.rating}</span>
            </Link>
            <Save id={p._id} />
            <Add p={p} />
          </article>
        ))}
      </div>
      {list.length > limit && (
        <button
          className="primary more"
          onClick={() => filter("limit", String(limit + 24))}
        >
          Show more ({list.length - limit} remaining)
        </button>
      )}
      {!list.length && (
        <section>
          <h2>{favorites ? "No saved items here" : "No products found"}</h2>
          <Link className="primary" to="/">
            Browse all products
          </Link>
        </section>
      )}
    </>
  );
}
