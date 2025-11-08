import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initConsoleFilter } from "./lib/consoleFilter";

// Initialize console filter to suppress analytics noise
initConsoleFilter();

createRoot(document.getElementById("root")!).render(<App />);
