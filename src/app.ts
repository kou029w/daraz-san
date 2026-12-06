import { App, AppOptions } from "@slack/bolt";
import { glob } from "node:fs/promises";
import path from "node:path";

const scriptsDir = path.join(__dirname, "scripts");

export const createApp = async (options: AppOptions) => {
  const app = new App(options);
  for await (const file of glob(`*${path.extname(__filename)}`, { cwd: scriptsDir })) {
    const { default: script } = await import(path.join(scriptsDir, file));
    if (Array.isArray(script)) {
      const handler = script.pop();
      const pattern: RegExp = script.at(-1);
      // context はリスナー間で共有され matches が上書きされるため、リスナーごとに作り直す
      app.message(...(script as [any]), (args: any) =>
        handler({ ...args, context: { ...args.context, matches: args.message.text.match(pattern) } }),
      );
    } else if (script instanceof Function) script(app);
  }
  return app;
};
