import { createHmac } from "node:crypto";
import { afterAll, beforeEach, expect, spyOn, test } from "bun:test";
import { createApp } from "../src/app";

// 外部 API の仕様変更に気づけるよう、Slack 以外は本物の API を呼ぶ

const signingSecret = "test";
const posts: string[] = [];
const realFetch = globalThis.fetch;
const fetchSpy = spyOn(globalThis, "fetch").mockImplementation((async (
  input: any,
  init?: any
) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url === "https://slack.com/api/auth.test") {
    return Response.json({ ok: true, user_id: "UBOT", bot_id: "BBOT" });
  }
  if (url === "https://slack.com/api/chat.postMessage") {
    posts.push(JSON.parse(init.body).text);
    return Response.json({ ok: true });
  }
  return realFetch(input, init);
}) as typeof fetch);
// 確率で黙るスクリプトも必ず応答させる
const randomSpy = spyOn(Math, "random").mockReturnValue(0);

afterAll(() => {
  fetchSpy.mockRestore();
  randomSpy.mockRestore();
});

const app = createApp({ token: "xoxb-test", signingSecret });

const isUnchiku = (post: string) => post.startsWith(":nya-n: < 【う・ん・ち・く】");

/** Slack からメッセージが届いたときの投稿を得る。乱数を固定するとうんちくが毎回付くので除く */
async function send(text: string, { unchiku = false } = {}) {
  posts.length = 0;
  const body = JSON.stringify({
    type: "event_callback",
    event: { type: "message", channel: "C1", user: "U1", text },
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = `v0=${createHmac("sha256", signingSecret)
    .update(`v0:${timestamp}:${body}`)
    .digest("hex")}`;
  const response = await app.handle(
    new Request("https://example.com/api/slack/events", {
      method: "POST",
      body,
      headers: {
        "x-slack-request-timestamp": timestamp,
        "x-slack-signature": signature,
      },
    })
  );
  expect(response.status).toBe(200);
  return posts.filter((post) => unchiku || !isUnchiku(post));
}

beforeEach(() => {
  posts.length = 0;
});

test("署名が正しくなければ 401", async () => {
  const response = await app.handle(
    new Request("https://example.com/api/slack/events", {
      method: "POST",
      body: "{}",
      headers: {
        "x-slack-request-timestamp": String(Math.floor(Date.now() / 1000)),
        "x-slack-signature": "v0=invalid",
      },
    })
  );
  expect(response.status).toBe(401);
});

test("自分の発言には応答しない", async () => {
  const body = JSON.stringify({
    type: "event_callback",
    event: { type: "message", channel: "C1", user: "UBOT", text: "555" },
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = `v0=${createHmac("sha256", signingSecret)
    .update(`v0:${timestamp}:${body}`)
    .digest("hex")}`;
  await app.handle(
    new Request("https://example.com/api/slack/events", {
      method: "POST",
      body,
      headers: {
        "x-slack-request-timestamp": timestamp,
        "x-slack-signature": signature,
      },
    })
  );
  expect(posts).toEqual([]);
});

test("apod", async () => {
  const [post] = await send("apod");
  expect(post).toMatch(/^宇宙って良いにゃーん\n.+\nhttps:\/\/\S+$/);
});

test("dns", async () => {
  expect(await send("example.com")).toEqual([
    expect.stringMatching(/^:nya-n: < example\.com は .+ ですにゃん$/),
  ]);
});

test("faiz", async () => {
  expect((await send("555"))[0]).toContain("変身！");
  expect((await send("551"))[0]).toContain("551の豚まんがあるときー？");
});

test("goku", async () => {
  expect(await send("おっぱい")).toEqual([":goku: < おっぺぇ"]);
});

test("ipinfo", async () => {
  const [post] = await send("8.8.8.8");
  expect(post).toContain('"ip": "8.8.8.8"');
});

test("json", async () => {
  expect(await send('<@UBOT> json {"a":1}')).toEqual([
    ':nya-n1: っ\n```\n{\n  "a": 1\n}\n```',
  ]);
  // メンションでなければ応答しない
  expect(await send('json {"a":1}')).toEqual([]);
});

test("morpheme", async () => {
  const [post] = await send("<@UBOT> morpheme すもももももももものうち");
  expect(post).toStartWith(":nya-n1: ＜ スモモモモモモモモノウチ\n表層形,品詞");
}, 30_000);

test("nurupo", async () => {
  expect(await send("ぬるぽ")).toEqual([":nya-n1: < にゃーん"]);
  expect(await send("だらず")).toEqual([
    ":nya-n1: < さんを付けろよデコスケ野郎っ！",
  ]);
  expect(await send("だらずさん")).toEqual([":nya-n1: < にゃーん"]);
  expect(await send("ラーメン")).toEqual([":nya-n1: < :ramen:"]);
  expect(await send("emacs と vi")).toEqual([
    ":nya-n1: < Emacs vs. Vi ファイ！",
  ]);
});

test("nyanchu", async () => {
  expect(await send("<@UBOT> ニャンちゅう ねこ")).toEqual([
    "お゛ぉ゛ん！ね゛こ゛た゛に゛ゃあ゛ん！ > :nyanchu:",
  ]);
});

test("random", async () => {
  expect(await send("<@UBOT> choice a b c")).toEqual([":nya-n: < a"]);
});

test("tellme", async () => {
  const [post] = await send("<@UBOT> tell me 鳥取県");
  expect(post).toStartWith(":nya-n1: ＜ 鳥取県（とっとりけん）は");
  // Wikipedia はときどき 429 を返す
}, { retry: 2 });

test("unchiku", async () => {
  // ASCII 以外の 4 文字以上で反応し、名詞の 1 つ (乱数を固定したので最初の名詞) のうんちくを語る
  const posts = await send("鳥取県の県庁所在地", { unchiku: true });
  expect(posts).toEqual([expect.stringMatching(/^:nya-n: < 【う・ん・ち・く】鳥取/)]);
}, { timeout: 30_000, retry: 2 });

test("weather", async () => {
  const [post] = await send("天気");
  const [, image, page] = post.split("\n");
  expect(page).toBe("https://www.tenki.jp/radar/7/34/");
  const response = await realFetch(image);
  expect(response.headers.get("content-type")).toBe("image/jpeg");
});

test("yakitori", async () => {
  expect(await send("焼き鳥")).toEqual([
    "串焼きでも食べるにゃん < :nya-n1:っ―ﾛ＠ﾛ＠ﾛ- ﾔｷﾄﾘ",
  ]);
});
