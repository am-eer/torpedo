import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const RootElement = document.getElementById("root");

if(!RootElement) {
    console.log("Root element not found");
} else {
    createRoot(RootElement).render(
        <StrictMode>
                <App />
        </StrictMode>,
    );
}