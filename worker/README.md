# sitestatus-trigger

5分おきに Uptime CI（`.github/workflows/uptime.yml`）を起動する Cloudflare Worker です。

GitHub Actions の定期実行（cron）は混雑や更新の少なさで間引かれ、数時間おきになることがあります。
そのため、Cloudflare の Cron Trigger から `repository_dispatch`（`event_type: uptime`）を送って起動します。

## 公開してよいもの・いけないもの

このリポジトリは公開です。**トークンは絶対にコミットしません。** トークンは Cloudflare の Secret にだけ入れます。
`.dev.vars` は `.gitignore` 済みです。

## セットアップ（初回）

1. GitHub で Fine-grained personal access token を作る
   - Repository access: `Shudo-Seitokai/sitestatus` だけ
   - Permissions: `Contents` を `Read and write`（`repository_dispatch` に必要。ほかは付けない）
   - 有効期限は長めにして、期限をメモしておく（切れると止まる）
2. Worker にトークンを登録する

   ```sh
   cd worker
   npx wrangler secret put GITHUB_TOKEN
   ```

3. デプロイする

   ```sh
   npx wrangler deploy
   ```

## 動作確認

- ローカルで定期実行を試す: `npx wrangler dev --test-scheduled` のあと `curl "http://localhost:8787/__scheduled"`（`.dev.vars` に `GITHUB_TOKEN=...` が必要）
- GitHub の Actions タブで、Uptime CI が `repository_dispatch` で動いていることを確認する
- Cloudflare のダッシュボード（Workers → sitestatus-trigger → Logs）で、エラーが出ていないか確認する

## 止まったとき

- Cloudflare の Logs に `repository_dispatch failed: 401` / `403` が出ていたら、トークンの期限切れか権限不足です。トークンを作り直して `wrangler secret put GITHUB_TOKEN` をやり直します。
- 5分おきの起動が重なっても、Uptime CI は同時に1つしか動かない設定（`concurrency`）なので問題ありません。
