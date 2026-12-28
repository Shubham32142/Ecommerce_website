/* eslint-disable react/prop-types */
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toggle, change } from "./cartSlice";
const paths = {
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20M4 6.5q8 4 16 0M4 17.5q8-4 16 0",
  heart: "M12 21 3.5 12a5.5 5.5 0 0 1 8.5-7 5.5 5.5 0 0 1 8.5 7Z",
  bag: "M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  plus: "M5 12h14M12 5v14",
  sort: "M7 20V4L3 8m14-4v16l4-4",
};
export function Icon({ name, filled = false }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Photo({ p, detail = false }) {
  const [failed, setFailed] = useState(null);
  if (failed === p._id)
    return (
      <div
        className="photo unavailable"
        role="img"
        aria-label={p.title + " photo unavailable"}
      >
        <Icon name="bag" />
        Photo unavailable
      </div>
    );
  return Number.isInteger(p.tile) ? (
    <div
      role="img"
      aria-label={p.title}
      className="photo"
      style={{
        backgroundPosition:
          (p.tile % 3) * 50 + "% " + Math.floor(p.tile / 3) * 50 + "%",
      }}
    />
  ) : (
    <img
      className="photo"
      loading={detail ? "eager" : "lazy"}
      decoding="async"
      src={detail ? p.images[0] : p.thumbnail || p.images[0]}
      alt={p.title}
      onError={(e) => {
        const img = e.currentTarget;
        if (img.src !== p.images[0] && p.images[0]?.startsWith("https://"))
          img.src = p.images[0];
        else setFailed(p._id);
      }}
    />
  );
}
export function Save({ id }) {
  const active = useSelector((s) => s.cart.saved.includes(id)),
    dispatch = useDispatch();
  return (
    <button
      aria-label="Save product"
      aria-pressed={active}
      className="save"
      onClick={() => dispatch(toggle(id))}
    >
      <Icon name="heart" filled={active} />
    </button>
  );
}
export function Add({ p, full }) {
  const dispatch = useDispatch(),
    qty = useSelector(
      (s) => s.cart.items.find((i) => i.id === p._id)?.quantity || 0,
    );
  return (
    <button
      className={full ? "primary" : "add"}
      disabled={qty >= 99}
      aria-label={"Add " + p.title + " to bag"}
      onClick={() => dispatch(change({ id: p._id, by: 1 }))}
    >
      {full
        ? qty
          ? "Add another · " + qty + " in bag"
          : "Add to bag"
        : qty || <Icon name="plus" />}
    </button>
  );
}
export function Price({ value }) {
  return (
    <strong>
      {value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      })}
    </strong>
  );
}
