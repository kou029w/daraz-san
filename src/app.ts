import { App as BoltApp, AppOptions } from "@slack/bolt";
import path from "node:path";
import { globSync } from "node:fs";

const scriptsPattern = path.join(__dirname, "scripts/*.js");
const scripts = globSync(scriptsPattern)
  .map(require)
  .map((m) => m.default ?? m);

class App extends BoltApp {
  constructor(options: AppOptions) {
    super(options);
    scripts.forEach((script) => {
      if (Array.isArray(script)) return this.message(...script);
      if (script instanceof Function) return script(this);
    });
  }
}

export default App;
