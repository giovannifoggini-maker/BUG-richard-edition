/**
 * Optional Cloudflare Cron Worker for Pages.
 * Variables: PAGES_CRON_URL
 * Secret: CRON_SECRET (also configured as a secret in Pages)
 * Cron: * * * * *
 */
export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil((async () => {
      if (!env.PAGES_CRON_URL || !env.CRON_SECRET) {
        console.error("PAGES_CRON_URL o CRON_SECRET non configurati");
        return;
      }
      const response = await fetch(env.PAGES_CRON_URL, {
        method: "POST",
        headers: { "Authorization": `Bearer ${env.CRON_SECRET}`, "Content-Type": "application/json" },
        body: "{}",
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) console.error("Scansione Pages non riuscita", response.status, await response.text());
    })());
  }
};
