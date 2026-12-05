import { App as BoltApp, AppOptions } from "@slack/bolt";
import apod from "./scripts/apod";
import dns from "./scripts/dns";
import faiz from "./scripts/faiz";
import goku from "./scripts/goku";
import ipinfo from "./scripts/ipinfo";
import json from "./scripts/json";
import morpheme from "./scripts/morpheme";
import nurupo from "./scripts/nurupo";
import nyanchu from "./scripts/nyanchu";
import random from "./scripts/random";
import tellme from "./scripts/tellme";
import unchiku from "./scripts/unchiku";
import weather from "./scripts/weather";
import yakitori from "./scripts/yakitori";

const scripts: any[] = [
  apod,
  dns,
  faiz,
  goku,
  ipinfo,
  json,
  morpheme,
  nurupo,
  nyanchu,
  random,
  tellme,
  unchiku,
  weather,
  yakitori,
];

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
