/**
 * FogLabs Deal Radar — legacy admin route replacement.
 * The old administrator-login handler must be overwritten with this file.
 * The no-login application is served as a static Pages asset at /deal-radar-app/.
 */
export async function onRequest({ request }) {
  const target = new URL("/deal-radar-app/", request.url);
  return new Response(null, {
    status: 302,
    headers: {
      Location: target.toString(),
      "Cache-Control": "no-store",
      "X-FogLabs-Route": "deal-radar-no-login-v2"
    }
  });
}
