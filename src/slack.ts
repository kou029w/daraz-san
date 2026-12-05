import { createHmac, timingSafeEqual } from "node:crypto";

// Slack Events API を受けてメッセージに応答する最小限の実装

type Context = { botUserId?: string; botId?: string; matches?: RegExpMatchArray };
type MessageEvent = {
  type: "message";
  subtype?: string;
  channel: string;
  user?: string;
  bot_id?: string;
  text?: string;
};
type Args = {
  message: MessageEvent;
  context: Context;
  say: (text: string) => Promise<unknown>;
};
type Filter = (args: Args) => boolean;
type Handler = (args: Args) => unknown;

/** ボットへのメンションで始まるメッセージのみ */
export const directMention: Filter = ({ message, context }) =>
  message.text?.match(/^<@([^>|]+)(?:\|[^>]+)?>/)?.[1] === context.botUserId;

export type AppOptions = { token?: string; signingSecret?: string };

export class App {
  #token: string;
  #signingSecret: string;
  #listeners: Array<{ filters: Filter[]; pattern: RegExp; handler: Handler }> =
    [];
  #auth?: Promise<{ user_id: string; bot_id: string }>;

  constructor({ token, signingSecret }: AppOptions) {
    if (!token) throw new Error("token is required");
    if (!signingSecret) throw new Error("signingSecret is required");
    this.#token = token;
    this.#signingSecret = signingSecret;
  }

  message(...args: [...Filter[], RegExp, Handler]) {
    const handler = args.pop() as Handler;
    const pattern = args.pop() as RegExp;
    this.#listeners.push({ filters: args as Filter[], pattern, handler });
  }

  async api(method: string, params: Record<string, unknown> = {}) {
    const response = await fetch(`https://slack.com/api/${method}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.#token}`,
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(params),
    });
    const data = await response.json();
    if (!data.ok) throw new Error(`${method}: ${data.error}`);
    return data;
  }

  #authTest() {
    this.#auth ??= this.api("auth.test").catch((e) => {
      this.#auth = undefined;
      throw e;
    });
    return this.#auth;
  }

  #verify(request: Request, body: string) {
    const timestamp = request.headers.get("x-slack-request-timestamp");
    const signature = request.headers.get("x-slack-signature");
    if (!timestamp || !signature) return false;
    // リプレイ攻撃対策: 5分以上前のリクエストは拒否
    if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 60 * 5) return false;
    const expected = `v0=${createHmac("sha256", this.#signingSecret)
      .update(`v0:${timestamp}:${body}`)
      .digest("hex")}`;
    return (
      signature.length === expected.length &&
      timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    );
  }

  async #dispatch(message: MessageEvent) {
    const { user_id: botUserId, bot_id: botId } = await this.#authTest();
    // 自分自身の発言は無視
    if (message.user === botUserId || message.bot_id === botId) return;
    const text = message.text ?? "";
    const say = (text: string) =>
      this.api("chat.postMessage", { channel: message.channel, text });

    await Promise.all(
      this.#listeners.map(async ({ filters, pattern, handler }) => {
        const matches = text.match(pattern);
        if (!matches) return;
        const args = { message, context: { botUserId, botId, matches }, say };
        if (!filters.every((filter) => filter(args))) return;
        try {
          await handler(args);
        } catch (e) {
          console.error(e);
        }
      })
    );
  }

  /** Slack からのリクエストを処理する (サーバーレスで中断されないよう処理完了後に応答) */
  async handle(request: Request): Promise<Response> {
    const body = await request.text();
    if (!this.#verify(request, body)) {
      return new Response("Unauthorized", { status: 401 });
    }
    const payload = JSON.parse(body);
    if (payload.type === "url_verification") {
      return Response.json({ challenge: payload.challenge });
    }
    if (payload.type === "event_callback" && payload.event?.type === "message") {
      try {
        await this.#dispatch(payload.event);
      } catch (e) {
        console.error(e);
      }
    }
    return new Response(null, { status: 200 });
  }
}
