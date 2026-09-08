import { z } from 'zod';

export const CONTACT_MAX_BODY_BYTES = 32 * 1024;

// Application policy choices, measured in JavaScript string units.
// Check raw length before trimming so padding cannot bypass the limit.
export const contactSchema = z.object({
  name: z.string().max(100).trim().min(1).regex(/^[^\r\n]+$/),
  email: z.string().max(254).trim().email(),
  message: z.string().max(5000).trim().min(1),
}).strict();

export class ContactBodyError extends Error {
  constructor(message: string, readonly status: 400 | 413 | 415) {
    super(message);
  }
}

export async function readContactBody(request: Request): Promise<unknown> {
  const mediaType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    throw new ContactBodyError('Content-Type must be application/json.', 415);
  }

  const reader = request.body?.getReader();
  if (!reader) throw new ContactBodyError('Invalid JSON body.', 400);

  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      // Count actual bytes instead of trusting a client-supplied Content-Length.
      if (size > CONTACT_MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new ContactBodyError('Request body is too large.', 413);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof ContactBodyError) throw error;
    throw new ContactBodyError('Invalid JSON body.', 400);
  } finally {
    reader.releaseLock();
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
    return JSON.parse(text);
  } catch {
    throw new ContactBodyError('Invalid JSON body.', 400);
  }
}
