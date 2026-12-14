import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { captureAttribution, getAttribution } from "./lib/tracking";
import { iniciarPostHog } from "./lib/posthog";
import { leerAngulo } from "./data/formulario";

captureAttribution();
iniciarPostHog({ angulo: leerAngulo(), attribution: getAttribution() });

createRoot(document.getElementById("root")!).render(<App />);
