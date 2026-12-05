import { ExpressReceiver } from "@slack/bolt";
import App from "../../dist/app";

const token = process.env.SLACK_BOT_TOKEN;
const signingSecret = process.env.SLACK_SIGNING_SECRET ?? "";
const receiver = new ExpressReceiver({
  signingSecret,
  endpoints: "/api/slack/events",
  // サーバーレスでは応答後に処理が中断されうるため、処理完了後に応答する
  processBeforeResponse: true,
});

new App({ token, receiver });

export default receiver.app;
