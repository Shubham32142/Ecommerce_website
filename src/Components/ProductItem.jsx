import { Link, useParams, useOutletContext } from "react-router-dom";
import { Photo, Save, Add, Price } from "./UI";
export default function ProductItem() {
  const { productId } = useParams(),
    { products } = useOutletContext();
  const p = products.find((item) => item._id === productId);
  return (
    <>
      <Link to="/">← Back to shop</Link>
      {p ? (
        <section className="detail">
          <Photo p={p} detail />
          <div>
            <small>
              {p.category} · ★ {p.rating}
            </small>
            <h1>{p.title}</h1>
            <Price value={p.price} />
            <p>{p.description}</p>
            <div className="row">
              <Add full p={p} />
              <Save id={p._id} />
            </div>
            <Link to="/cart">View bag →</Link>
          </div>
        </section>
      ) : (
        <h2>Product unavailable</h2>
      )}
    </>
  );
}
