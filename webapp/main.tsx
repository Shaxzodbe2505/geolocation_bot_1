import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import 'leaflet-draw/dist/leaflet.draw.css';
import "./index.css";
import App from "./App.tsx";
import { AdminApp } from "./AdminApp.tsx";

// URL bo'yicha qaysi app ni ko'rsatish
const isAdminPath = window.location.pathname.includes('/admin');

if (import.meta.env.DEV) {
  console.log('App initializing...');
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isAdminPath ? <AdminApp /> : <App />}
  </StrictMode>
);
