// 5分おきに Uptime CI を起動する Cloudflare Worker。
// GitHub Actions の定期実行（cron）は間引かれて数時間おきになることがあるため、外から起動する。
// 起動は repository_dispatch（event_type: "uptime"）。.github/workflows/uptime.yml がこれを受ける。
// トークンは Secret（GITHUB_TOKEN）にだけ置き、コードには書かない。

async function dispatch(env) {
  const response = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/dispatches`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "sitestatus-trigger",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({ event_type: "uptime" }),
  });
  // 成功は 204 No Content
  if (response.status !== 204) {
    throw new Error(`repository_dispatch failed: ${response.status} ${await response.text()}`);
  }
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(dispatch(env));
  },
  // 公開URLでは何も返さない（workers_dev は無効にしてある）
  async fetch() {
    return new Response("Not found", { status: 404 });
  },
};
