# だらずさん ⚡

[Bolt](https://github.com/slackapi/bolt-js) で作られた [だらずさん](https://github.com/daraz-tek/daraz-bot)

1. デプロイ
2. Slack アプリの作成
3. 環境変数の設定

## デプロイ

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkou029w%2Fdaraz-san)

## Slack アプリの作成

[Slack アプリを作成](https://api.slack.com/apps?new_app=1&manifest_yaml=%7Bdisplay_information%3A%20%7Bname%3A%20%E3%81%A0%E3%82%89%E3%81%9A%E3%81%95%E3%82%93%7D%2C%20features%3A%20%7Bbot_user%3A%20%7Bdisplay_name%3A%20daraz-san%7D%7D%2C%20oauth_config%3A%20%7Bscopes%3A%20%7Bbot%3A%20%5Bchannels%3Ahistory%2C%20chat%3Awrite%5D%7D%7D%2C%20settings%3A%20%7Bevent_subscriptions%3A%20%7Brequest_url%3A%20%22https%3A%2F%2Fdaraz-san.vercel.app%2Fapi%2Fslack%2Fevents%22%2C%20bot_events%3A%20%5Bmessage.channels%5D%7D%7D%7D)

リンク先でワークスペースを選択し、Manifest の `request_url` の `daraz-san` の部分を Vercel のプロジェクト名に変更して、Slack アプリを作成します。

手動で作成する場合は [Slack Applications](https://api.slack.com/apps) → Create New App → From an app manifest で、下記の Manifest の `{Vercelのプロジェクト名}` の部分を変更してコピペします。

```yaml
display_information:
  name: だらずさん
features:
  bot_user:
    display_name: daraz-san
oauth_config:
  scopes:
    bot:
      - channels:history
      - chat:write
settings:
  event_subscriptions:
    request_url: https://{Vercelのプロジェクト名}.vercel.app/api/slack/events
    bot_events:
      - message.channels
```

## 環境変数の設定

[Vercel Dashboard](https://vercel.com/dashboard) → 対象のプロジェクト → Settings → Environment Variables

- `SLACK_BOT_TOKEN` ... [Slack Applications](https://api.slack.com/apps) → だらずさん → Permissions ページにある `xoxb-` から始まるボットトークン
- `SLACK_SIGNING_SECRET` ... [Slack Applications](https://api.slack.com/apps) → だらずさん → Basic Information ページにある Signing Secret

これらの環境変数を設定後、再びデプロイして反映します。
