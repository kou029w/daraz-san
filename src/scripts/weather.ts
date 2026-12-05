import nyanco from "./utils/nyanco";

const timeZone = "Asia/Tokyo";
const prefNumber = 34;
const pageURL = `https://www.tenki.jp/radar/7/${prefNumber}/`;
const interval = 5 * 60 * 1000;

const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const toParts = (date: Date) =>
  Object.fromEntries(
    dateTimeFormat.formatToParts(date).map(({ type, value }) => [type, value])
  );

export default [
  /天気/,
  async ({ say }: any) => {
    // 直近の画像はまだ公開されていないことがあるので、5分以上前の5分単位の時刻にする
    const target = new Date(
      Math.floor((Date.now() - interval) / interval) * interval
    );
    const t = toParts(target);
    const imgURL = `https://static.tenki.jp/static-images/radar/${t.year}/${t.month}/${t.day}/${t.hour}/${t.minute}/${t.second}/pref-${prefNumber}-large.jpg`;

    return say(
      [
        `${nyanco()} ＜ ${t.hour}時${t.minute}分の雨雲の様子にゃーん`,
        imgURL,
        pageURL,
      ].join("\n")
    );
  },
];
