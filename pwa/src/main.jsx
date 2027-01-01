import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import PwaApp from "./PwaApp.jsx";
import "./styles/pwa.css";

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(() => {});
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <PwaApp />
  </StrictMode>
);
