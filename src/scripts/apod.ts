// https://api.nasa.gov/assets/files/apod/APOD-APIs-and-RSS-info.pdf
const API_URL = "https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1";

export default [
  /apod|galaxy|spa+ce|宇宙|コスモ|銀河/i,
  async ({ say }: any) => {
    const response = await fetch(API_URL);
    const [apod] = response.ok ? await response.json() : [];
    if (!apod) {
      return say("APODの画像が取れなかったにゃーん");
    }
    // 動画の回の hdurl はサムネイルなので APOD のページを貼る
    const url =
      apod.media_type === "image" && apod.hdurl ? apod.hdurl : apod.permalink;
    return say(`宇宙って良いにゃーん\n${apod.title}\n${url}`);
  },
];
