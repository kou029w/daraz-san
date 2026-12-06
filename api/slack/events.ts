import { createApp } from "../../src/app";

const app = createApp({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
});

export const POST = async (request: Request) => (await app).handle(request);
