import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import App from "./App";
import "./index.css";
import "./i18n";
import RouteLanguage from "./components/RouteLanguage";
import { prepareBoot } from "./lib/boot";

// Keeps the prerendered HTML on screen until React has the full page ready.
ReactDOM.createRoot(prepareBoot()).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <RouteLanguage>
          <App />
        </RouteLanguage>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>,
);
