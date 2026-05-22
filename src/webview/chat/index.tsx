import { createRoot } from "react-dom/client";
import { App } from "./App";

const el = document.getElementById("root");

if (!el) {
  document.body.innerText = "Error: #root element not found";
} else {
  try {
    const root = createRoot(el);
    root.render(<App />);
  } catch (err) {
    el.innerText = "Error: " + String(err);
  }
}
