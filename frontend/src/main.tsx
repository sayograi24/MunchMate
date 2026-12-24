import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import "@fontsource-variable/inter";

import App from "../src/app/App";
import { BusinessSettingsProvider } from "../src/app/providers/BusinessSettingsProviderView";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BusinessSettingsProvider>
      <App />
    </BusinessSettingsProvider>
  </StrictMode>
);
