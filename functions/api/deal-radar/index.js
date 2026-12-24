import { handlePagesRequest } from "../../../lib/deal-radar-core.js";

export async function onRequest(context) {
  return handlePagesRequest(context.request, context.env);
}
