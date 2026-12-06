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

export default async (req: IncomingMessage, res: ServerResponse) => {
  await ready;
  receiver.app(req, res);
};
