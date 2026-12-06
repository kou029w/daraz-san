import { glob } from "node:fs/promises";
import path from "node:path";
import { App, AppOptions } from "./slack";

const scriptsDir = path.join(__dirname, "scripts");

export const createApp = async (options: AppOptions) => {
  const app = new App(options);
  const files: string[] = [];
  for await (const file of glob(`*${path.extname(__filename)}`, { cwd: scriptsDir })) files.push(file);
  for (const file of files.sort()) {
    const { default: script } = await import(path.join(scriptsDir, file));
    if (Array.isArray(script)) app.message(...(script as [any, any]));
    else if (script instanceof Function) script(app);
  }
  return app;
};
