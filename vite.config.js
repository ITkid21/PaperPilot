import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const repository = process.env.GITHUB_REPOSITORY || "";
const [repositoryOwner, repositoryName] = repository.split("/");
const githubPagesBase = repositoryName && repositoryName !== `${repositoryOwner}.github.io`
  ? `/${repositoryName}/`
  : "/";

export default defineConfig({
  base: process.env.VITE_BASE_PATH || (process.env.GITHUB_ACTIONS === "true" ? githubPagesBase : "/"),
  plugins: [react(), tailwindcss()],
});
