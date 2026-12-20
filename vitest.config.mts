import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    /**
     * RELEASE-S1: bound worker concurrency.
     *
     * Vitest defaults to `cores - 1` forks (11 on a 12-thread machine). The heavy
     * component suites (AdminPicker, TaskCreatePage, TeamKpiDashboard) render
     * large trees and exceeded the 5s per-test budget whenever the full suite
     * saturated every core, failing intermittently while passing in isolation.
     * Four workers keep those renders comfortably inside the timeout without
     * changing any assertion, timeout or production component.
     */
    maxWorkers: 4,
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
});
