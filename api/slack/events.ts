import { createApp } from "../../src/app";

const app = createApp({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
});

export const POST = (request: Request) => app.handle(request);
