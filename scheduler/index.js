/**
 * Optional Cron Worker for the Pages-hosted Deal Radar.
 * Pages needs CRON_SECRET as a Secret; this Worker needs the same CRON_SECRET.
 */
export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil((async () => {
      if (!env.PAGES_CRON_URL || !env.CRON_SECRET) {
        console.error("PAGES_CRON_URL o CRON_SECRET mancanti");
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
      if (!response.ok) console.error("Pages cron run failed", response.status, await response.text());
    })());
  }
};
