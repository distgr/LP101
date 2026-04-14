import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectLicense = readFileSync(resolve(__dirname, "LICENSE"), "utf8");

function resolveBase(mode) {
  if (mode !== "production") {
    return "/";
  }

  const repo = process.env.GITHUB_REPOSITORY?.split("/")[1] || "";
  if (!repo || repo.endsWith(".github.io")) {
    return "/";
  }

  return `/${repo}/`;
}

export default defineConfig(({ mode }) => ({
  base: resolveBase(mode),
  define: {
    __PROJECT_LICENSE__: JSON.stringify(projectLicense)
  },
  plugins: [react()]
}));
