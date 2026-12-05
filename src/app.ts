import { App, AppOptions } from "./slack";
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

export const createApp = (options: AppOptions) => {
  const app = new App(options);
  scripts.forEach((script) => {
    if (Array.isArray(script)) return app.message(...(script as [any, any]));
    if (script instanceof Function) return script(app);
  });
  return app;
};
