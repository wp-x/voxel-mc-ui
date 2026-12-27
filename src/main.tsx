import React from "react";
import ReactDOM from "react-dom/client";
import "./lib/core/tokens.css";
import "./lib/core/prose.css";
import "./workbench/workbench.css";
import App from "./App";

const rootEl = document.getElementById("root");
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
