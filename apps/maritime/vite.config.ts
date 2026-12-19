import { angularWorkerApp } from "@markets/platform/vite";
import { defineConfig } from "vite-plus";

export default defineConfig(angularWorkerApp({ worker: "maritime" }));
