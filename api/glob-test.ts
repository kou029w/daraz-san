// 一時的な検証用エンドポイント: node:fs/promises glob と動的インポートがデプロイ先で動くか確かめる
import { glob } from "node:fs/promises";
import path from "node:path";

const scriptsDir = path.join(__dirname, "../src/scripts");

export const GET = async () => {
  const files: string[] = [];
  for await (const file of glob("*.{js,ts}", { cwd: scriptsDir })) files.push(file);
  files.sort();

  const imports = await Promise.all(
    files.map(async (file) => {
      try {
        const mod = await import(path.join(scriptsDir, file));
        const script = mod.default?.default ?? mod.default;
        return { file, ok: true, kind: Array.isArray(script) ? "array" : typeof script };
      } catch (error) {
        return { file, ok: false, error: String(error) };
      }
    }),
  );

  return Response.json({
    commit: process.env.VERCEL_GIT_COMMIT_SHA,
    node: process.version,
    dirname: __dirname,
    scriptsDir,
    files,
    imports,
  });
};
