import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./Components/Store";
import App from "./App";
import ProductList from "./Components/ProductList";
import ProductItem from "./Components/ProductItem";
import Cart from "./Components/Cart";
import Checkout from "./Components/Checkout";
import AboutUs from "./Components/AboutUs";
import Contact from "./Components/Contact";
import "./index.css";
const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <ProductList /> },
      { path: "products/:productId", element: <ProductItem /> },
      { path: "cart", element: <Cart /> },
      { path: "checkout", element: <Checkout /> },
      { path: "aboutus", element: <AboutUs /> },
      { path: "contact", element: <Contact /> },
      { path: "*", element: <h1>Page not found</h1> },
    ],
  },
]);
createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <RouterProvider router={router} />
  </Provider>,
);
