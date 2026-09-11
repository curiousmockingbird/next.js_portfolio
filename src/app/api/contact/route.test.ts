/** @jest-environment node */

import { writeFileSync } from 'node:fs';
import nodemailer from 'nodemailer';
import { POST } from './route';
import {
  CONTACT_RATE_LIMIT,
  CONTACT_RATE_LIMIT_WINDOW_MS,
  resetContactRateLimitForTests,
} from '@/lib/contact-rate-limit';

// Exercise real Nodemailer message construction entirely in memory.
// createTransport is replaced before the route can create an SMTP connection.
jest.mock('nodemailer', () => ({
  __esModule: true,
  default: { createTransport: jest.fn() },
}));

const validInput = {
  name: 'Boundary Test',
  email: 'tester@example.com',
  message: 'A normal contact message.',
};
const createTransport = nodemailer.createTransport as jest.Mock;
const realNodemailer = jest.requireActual('nodemailer');
const evidence: Array<Record<string, unknown>> = [];
let sendMail: jest.Mock;
let errorLog: jest.SpyInstance;

function request(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://localhost:3000/api/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-vercel-forwarded-for': '203.0.113.10',
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

async function record(label: string, response: Response) {
  evidence.push({
    test: label,
    status: response.status,
    response: await response.clone().text(),
    transportCreations: createTransport.mock.calls.length,
    mailCalls: sendMail.mock.calls.length,
  });
  return response;
}

beforeEach(() => {
  resetContactRateLimitForTests();
  const transport = realNodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: 'unix',
  });
  sendMail = jest.fn(transport.sendMail.bind(transport));
  createTransport.mockReset().mockReturnValue({ sendMail });
  errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  errorLog.mockRestore();
});

afterAll(() => {
  // Opt-in evidence capture; no request values, email content, or credentials.
  if (process.env.CONTACT_EVIDENCE_FILE) {
    writeFileSync(process.env.CONTACT_EVIDENCE_FILE, JSON.stringify({
      capturedAt: new Date().toISOString(),
      node: process.version,
      environment: 'Jest route-handler tests with real Nodemailer stream transport; no HTTP server or SMTP delivery',
      tests: evidence,
    }, null, 2) + '\n');
  }
});

describe('VA-001: validate input before email processing', () => {
  const invalidCases: Array<[string, unknown]> = [
    ['original combined malformed fields', { name: 12345, email: 'this-is-not-an-email', message: true }],
    ['boolean message', { ...validInput, message: true }],
    ['numeric name', { ...validInput, name: 12345 }],
    ['invalid email format', { ...validInput, email: 'this-is-not-an-email' }],
    ['missing message', { name: validInput.name, email: validInput.email }],
    ['missing name', { email: validInput.email, message: validInput.message }],
    ['missing email', { name: validInput.name, message: validInput.message }],
    ['empty message', { ...validInput, message: '' }],
    ['whitespace-only message', { ...validInput, message: '   ' }],
    ['whitespace-only name', { ...validInput, name: '   ' }],
    ['null message', { ...validInput, message: null }],
    ['object message', { ...validInput, message: { unexpected: 'object' } }],
    ['array message', { ...validInput, message: ['unexpected'] }],
    ['null request body', null],
    ['array request body', [validInput]],
    ['unknown field', { ...validInput, extra: true }],
    ['101-character name', { ...validInput, name: 'A'.repeat(101) }],
    ['5001-character message', { ...validInput, message: 'A'.repeat(5001) }],
    ['255-character email', { ...validInput, email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(62)}` }],
    ['newline in name', { ...validInput, name: 'Boundary\r\nTest' }],
  ];

  test.each(invalidCases)('rejects %s without creating an email transport', async (label, input) => {
    const response = await record(label, await POST(request(input)));
    expect(response.status).toBe(422);
    expect(createTransport).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
    expect(await response.json()).toEqual({ error: 'Invalid contact form data.' });
  });

  test('accepts a valid submission and constructs both messages', async () => {
    const response = await record('valid submission', await POST(request(validInput)));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 200 });
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(sendMail.mock.calls[0][0]).toMatchObject({ text: validInput.message });
    expect(sendMail.mock.calls[1][0]).toMatchObject({ to: validInput.email });
    const firstMessage = await sendMail.mock.results[0].value;
    expect(firstMessage.message.toString()).toContain(validInput.message);
  });

  test('accepts the documented maximum field lengths', async () => {
    const input = {
      name: 'A'.repeat(100),
      email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}`,
      message: 'A'.repeat(5000),
    };
    const response = await record('maximum field lengths', await POST(request(input)));
    expect(response.status).toBe(200);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  test('accepts one-character content and Unicode names', async () => {
    const response = await record('minimum content and Unicode name', await POST(request({
      ...validInput, name: 'José O’Brian', message: '¡',
    })));
    expect(response.status).toBe(200);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  test('trims surrounding whitespace before composing email', async () => {
    const response = await record('trimmed input', await POST(request({
      name: '  Boundary Test  ', email: '  tester@example.com  ', message: '  Hello!  ',
    })));
    expect(response.status).toBe(200);
    expect(sendMail.mock.calls[0][0]).toMatchObject({ subject: 'New Message from Boundary Test', text: 'Hello!' });
    expect(sendMail.mock.calls[1][0]).toMatchObject({ to: 'tester@example.com' });
  });
});

describe('Request parsing and bounded bodies', () => {
  test('returns a controlled 400 for malformed JSON', async () => {
    const response = await record('malformed JSON', await POST(new Request('http://localhost:3000/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"name":',
    })));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid JSON body.' });
    expect(createTransport).not.toHaveBeenCalled();
  });

  test('returns a controlled 400 for an empty body', async () => {
    const response = await record('empty body', await POST(new Request('http://localhost:3000/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '',
    })));
    expect(response.status).toBe(400);
    expect(createTransport).not.toHaveBeenCalled();
  });

  test('rejects unsupported content types', async () => {
    const response = await record('unsupported media type', await POST(request(validInput, { 'Content-Type': 'text/plain' })));
    expect(response.status).toBe(415);
    expect(createTransport).not.toHaveBeenCalled();
  });

  test('accepts JSON with a charset parameter', async () => {
    const response = await record('JSON charset parameter', await POST(request(validInput, { 'Content-Type': 'application/json; charset=utf-8' })));
    expect(response.status).toBe(200);
  });

  test('accepts a JSON body at the 32 KiB boundary', async () => {
    const json = JSON.stringify(validInput);
    const response = await record('32 KiB body', await POST(new Request('http://localhost:3000/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: json + ' '.repeat(32768 - Buffer.byteLength(json)),
    })));
    expect(response.status).toBe(200);
  });

  test.each([{}, { 'Content-Length': '1' }])('rejects an oversized streamed body with headers %j', async (extraHeaders) => {
    const cancelled = jest.fn();
    // Valid JSON followed by whitespace, split into a finite series of chunks.
    const finiteChunks = [JSON.stringify(validInput), ...Array(5).fill(' '.repeat(8192))];
    const stream = new ReadableStream({
      start(controller) {
        finiteChunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
      },
      pull(controller) { controller.close(); },
      cancel: cancelled,
    });
    const streamedRequest = new Request('http://localhost:3000/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...extraHeaders },
      body: stream, duplex: 'half',
    } as RequestInit);
    const response = await record(`oversized stream (${extraHeaders['Content-Length'] ? 'false' : 'absent'} Content-Length)`, await POST(streamedRequest));
    expect(response.status).toBe(413);
    expect(createTransport).not.toHaveBeenCalled();
    expect(cancelled).toHaveBeenCalled();
  });
});

describe('Contact submission rate limit', () => {
  test('allows five accepted submissions per client within ten minutes', async () => {
    for (let attempt = 0; attempt < CONTACT_RATE_LIMIT; attempt += 1) {
      const response = await POST(request(validInput));
      expect(response.status).toBe(200);
    }

    expect(createTransport).toHaveBeenCalledTimes(CONTACT_RATE_LIMIT);
    expect(sendMail).toHaveBeenCalledTimes(CONTACT_RATE_LIMIT * 2);
  });

  test('rejects the sixth accepted submission before email processing', async () => {
    const now = 1_800_000_000_000;
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(now);

    try {
      for (let attempt = 0; attempt < CONTACT_RATE_LIMIT; attempt += 1) {
        expect((await POST(request(validInput))).status).toBe(200);
      }

      const response = await POST(request(validInput));
      expect(response.status).toBe(429);
      expect(await response.json()).toEqual({
        error: 'Too many contact submissions. Please try again later.',
      });
      expect(response.headers.get('Retry-After')).toBe('600');
      expect(response.headers.get('RateLimit-Limit')).toBe('5');
      expect(response.headers.get('RateLimit-Remaining')).toBe('0');
      expect(createTransport).toHaveBeenCalledTimes(CONTACT_RATE_LIMIT);
      expect(sendMail).toHaveBeenCalledTimes(CONTACT_RATE_LIMIT * 2);
    } finally {
      nowSpy.mockRestore();
    }
  });

  test('enforces the allowance across concurrent submissions in one process', async () => {
    const responses = await Promise.all(
      Array.from(
        { length: CONTACT_RATE_LIMIT + 1 },
        () => POST(request(validInput)),
      ),
    );

    expect(responses.filter(({ status }) => status === 200)).toHaveLength(CONTACT_RATE_LIMIT);
    expect(responses.filter(({ status }) => status === 429)).toHaveLength(1);
    expect(createTransport).toHaveBeenCalledTimes(CONTACT_RATE_LIMIT);
    expect(sendMail).toHaveBeenCalledTimes(CONTACT_RATE_LIMIT * 2);
  });

  test('allows a client to submit again after the ten-minute window', async () => {
    const start = 1_800_000_000_000;
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(start);

    try {
      for (let attempt = 0; attempt < CONTACT_RATE_LIMIT; attempt += 1) {
        await POST(request(validInput));
      }
      expect((await POST(request(validInput))).status).toBe(429);

      nowSpy.mockReturnValue(start + CONTACT_RATE_LIMIT_WINDOW_MS);
      expect((await POST(request(validInput))).status).toBe(200);
      expect(sendMail).toHaveBeenCalledTimes((CONTACT_RATE_LIMIT + 1) * 2);
    } finally {
      nowSpy.mockRestore();
    }
  });

  test('maintains separate allowances for different clients', async () => {
    for (let attempt = 0; attempt < CONTACT_RATE_LIMIT; attempt += 1) {
      await POST(request(validInput));
    }

    const otherClient = await POST(request(validInput, {
      'x-vercel-forwarded-for': '198.51.100.25',
    }));
    expect(otherClient.status).toBe(200);
  });

  test('does not count invalid requests as accepted submissions', async () => {
    for (let attempt = 0; attempt < CONTACT_RATE_LIMIT + 2; attempt += 1) {
      expect((await POST(request({ ...validInput, email: 'invalid' }))).status).toBe(422);
    }

    for (let attempt = 0; attempt < CONTACT_RATE_LIMIT; attempt += 1) {
      expect((await POST(request(validInput))).status).toBe(200);
    }
    expect((await POST(request(validInput))).status).toBe(429);
  });
});

describe('VA-002: controlled backend errors', () => {
  test.each([1, 2])('does not disclose a failure from sendMail call %i', async (callNumber) => {
    const internalDetail = 'Synthetic SMTP failure: private-test-host, diagnostic-marker';
    if (callNumber === 2) sendMail.mockResolvedValueOnce({ messageId: 'in-memory-test' });
    sendMail.mockRejectedValueOnce(new Error(internalDetail));
    const response = await record(`email failure on call ${callNumber}`, await POST(request(validInput)));
    expect(response.status).toBe(500);
    const body = await response.text();
    expect(body).not.toContain(internalDetail);
    expect(JSON.parse(body)).toEqual({ error: 'Unable to send your message. Please try again later.' });
    expect(errorLog).toHaveBeenCalled();
    expect(sendMail).toHaveBeenCalledTimes(callNumber);
  });
});
