import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";
import ReactGA from "react-ga4";
import { migrateLegacyHashUrl } from "./lib/legacyUrls";

// Old #/route links → /route (must run before the router reads the URL).
migrateLegacyHashUrl();

// Initialize Google Analytics with your Measurement ID
ReactGA.initialize("G-N3CFGQH18Y");

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Page views (including the initial one) are sent on every route change
// by RouteEffects in src/components/layout/Layout.tsx.

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
