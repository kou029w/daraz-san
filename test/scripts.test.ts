import { createHmac } from "node:crypto";
import { expect, spyOn, test } from "bun:test";
import { createApp } from "../src/app";

const signingSecret = "test";
const posts: string[] = [];
const realFetch = globalThis.fetch;

spyOn(globalThis, "fetch").mockImplementation((async (input: any, init?: any) => {
  switch (String(input)) {
    case "https://slack.com/api/auth.test":
      return Response.json({ ok: true, user_id: "UBOT", bot_id: "BBOT" });
    case "https://slack.com/api/chat.postMessage":
      posts.push(JSON.parse(init.body).text);
      return Response.json({ ok: true });
    default:
      return realFetch(input, init);
  }
}) as typeof fetch);
spyOn(Math, "random").mockReturnValue(0);

const app = await createApp({ token: "xoxb-test", signingSecret });

const request = (body: string, sign = true) => {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const hmac = createHmac("sha256", signingSecret).update(`v0:${timestamp}:${body}`);
  return new Request("https://example.com/api/slack/events", {
    method: "POST",
    body,
    headers: {
      "x-slack-request-timestamp": timestamp,
      "x-slack-signature": sign ? `v0=${hmac.digest("hex")}` : "v0=invalid",
    },
  });
};

const isUnchiku = (post: string) => post.startsWith(":nya-n: < 【う・ん・ち・く】");

async function send(text: string, { user = "U1", unchiku = false } = {}) {
  posts.length = 0;
  const event = { type: "message", channel: "C1", user, text };
  const response = await app.handle(request(JSON.stringify({ type: "event_callback", event })));
  expect(response.status).toBe(200);
  return posts.filter((post) => unchiku || !isUnchiku(post));
}

test("署名が正しくなければ 401", async () => {
  expect((await app.handle(request("{}", false))).status).toBe(401);
});

test("自分の発言には応答しない", async () => {
  expect(await send("555", { user: "UBOT" })).toEqual([]);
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
  expect(await send('<@UBOT> json {"a":1}')).toEqual([':nya-n1: っ\n```\n{\n  "a": 1\n}\n```']);
  expect(await send('json {"a":1}')).toEqual([]);
});

test("morpheme", async () => {
  const [post] = await send("<@UBOT> morpheme すもももももももものうち");
  expect(post).toStartWith(":nya-n1: ＜ スモモモモモモモモノウチ\n表層形,品詞");
}, 30_000);

test("nurupo", async () => {
  expect(await send("ぬるぽ")).toEqual([":nya-n1: < にゃーん"]);
  expect(await send("だらず")).toEqual([":nya-n1: < さんを付けろよデコスケ野郎っ！"]);
  expect(await send("だらずさん")).toEqual([":nya-n1: < にゃーん"]);
  expect(await send("ラーメン")).toEqual([":nya-n1: < :ramen:"]);
  expect(await send("emacs と vi")).toEqual([":nya-n1: < Emacs vs. Vi ファイ！"]);
});

test("nyanchu", async () => {
  expect(await send("<@UBOT> ニャンちゅう ねこ")).toEqual(["お゛ぉ゛ん！ね゛こ゛た゛に゛ゃあ゛ん！ > :nyanchu:"]);
});

test("random", async () => {
  expect(await send("<@UBOT> choice a b c")).toEqual([":nya-n: < a"]);
});

test("tellme", async () => {
  const [post] = await send("<@UBOT> tell me 鳥取県");
  expect(post).toStartWith(":nya-n1: ＜ 鳥取県（とっとりけん）は");
}, { retry: 2 });

test("unchiku", async () => {
  const posts = await send("鳥取県の県庁所在地", { unchiku: true });
  expect(posts).toEqual([expect.stringMatching(/^:nya-n: < 【う・ん・ち・く】鳥取/)]);
}, { timeout: 30_000, retry: 2 });

test("weather", async () => {
  const [post] = await send("天気");
  const [, image, page] = post.split("\n");
  expect(page).toBe("https://www.tenki.jp/radar/7/34/");
  expect((await realFetch(image)).headers.get("content-type")).toBe("image/jpeg");
});

test("yakitori", async () => {
  expect(await send("焼き鳥")).toEqual(["串焼きでも食べるにゃん < :nya-n1:っ―ﾛ＠ﾛ＠ﾛ- ﾔｷﾄﾘ"]);
});
