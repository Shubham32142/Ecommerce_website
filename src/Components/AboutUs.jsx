import { Link } from "react-router-dom";
export default function AboutUs() {
  return (
    <section>
      <h1>About ShoppyGlobe</h1>
      <p>
        We bring together everyday objects for home, work and weekends away.
        Browse the collection or tap the heart on any product to save it on this
        device.
      </p>
      <Link className="primary" to="/">
        Explore the shop
      </Link>
    </section>
  );
}
