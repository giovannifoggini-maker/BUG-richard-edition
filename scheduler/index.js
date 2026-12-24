/**
 * Tiny Cloudflare Cron Worker for a Pages-hosted Deal Radar.
 * Configure secrets/vars:
 *   PAGES_CRON_URL = https://<your-pages-domain>/api/deal-radar/cron/run
 *   CRON_SECRET    = same secret as the Pages project
 * Attach Cron Trigger (one-minute schedule): * * * * *
 */
export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil((async () => {
      if (!env.PAGES_CRON_URL || !env.CRON_SECRET) {
        console.error("PAGES_CRON_URL or CRON_SECRET missing");
        return;
      }
      const response = await fetch(env.PAGES_CRON_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.CRON_SECRET}`,
          "Content-Type": "application/json"
        },
        body: "{}",
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) {
        console.error("Pages scheduled scan failed", response.status, await response.text());
      }
    })());
  }
};
