/**
 * Catch-all replacement for the former admin/login Function.
 * This route never asks for or validates a password.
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
