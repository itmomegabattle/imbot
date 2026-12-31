import type { IncomingMessage } from "node:http";

export class BodyTooLarge extends Error {}

// Serverless hosts may already have consumed the stream and populated request.body.
export async function jsonBody(req: IncomingMessage & { body?: unknown }, limit: number) {
  const body = req.body;
  if (body !== undefined) {
    const raw = Buffer.isBuffer(body)
      ? body
      : Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
    if (raw.length > limit) throw new BodyTooLarge();
    return JSON.parse(raw.toString("utf8"));
  }

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > limit) throw new BodyTooLarge();
    chunks.push(bytes);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
