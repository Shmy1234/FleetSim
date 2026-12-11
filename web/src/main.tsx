import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";
import "./dashboard.css";

const fetcher = (url: string) => fetch(url);
const root = document.getElementById("root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <App fetcher={fetcher} />
    </StrictMode>,
  );
}
