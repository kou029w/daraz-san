import { ExpressReceiver } from "@slack/bolt";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createApp } from "../../src/app";

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET ?? "",
  endpoints: "/api/slack/events",
  // サーバーレスでは応答後に処理が中断されうるため、処理完了後に応答する
  processBeforeResponse: true,
});

const ready = createApp({ token: process.env.SLACK_BOT_TOKEN, receiver });

// 計測用: 応答までの時間と Slack のリトライを記録する
let requests = 0;

export default async (req: IncomingMessage, res: ServerResponse) => {
  const start = performance.now();
  const log = {
    request: ++requests,
    sinceBootMs: Math.round(start),
    retryNum: req.headers["x-slack-retry-num"],
    retryReason: req.headers["x-slack-retry-reason"],
    readyMs: 0,
    totalMs: 0,
    status: 0,
  };
  res.on("finish", () => {
    log.totalMs = Math.round(performance.now() - start);
    log.status = res.statusCode;
    console.log(`slack-timing ${JSON.stringify(log)}`);
  });
  await ready;
  log.readyMs = Math.round(performance.now() - start);
  receiver.app(req, res);
};
