import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { initBackend } from "./base44Client.js";
import "./index.css";

initBackend()
  .catch(() => {})
  .finally(() => {
    createRoot(document.getElementById("root")).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  });
