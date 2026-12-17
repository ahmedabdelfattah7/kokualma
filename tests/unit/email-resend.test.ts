import { describe, expect, it } from "vitest";
import { createResendSender, RESEND_API_URL, type EmailMessage } from "@/server/email";

const message: EmailMessage = {
  from: "KUKO ALMA <orders@example.test>",
  to: "customer@example.test",
  replyTo: "reply@example.test",
  subject: "Your order KA-1001",
  html: "<p>Hello &amp; welcome</p>",
  text: "Hello & welcome",
};

interface CapturedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

function fakeFetch(response: Response | Error, captured: CapturedRequest[]): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers: Record<string, string> = {};
    if (init?.headers && typeof init.headers === "object" && !Array.isArray(init.headers)) {
      for (const [key, value] of Object.entries(init.headers as Record<string, string>)) {
        headers[key] = value;
      }
    }
    captured.push({
      url: String(input),
      method: init?.method ?? "GET",
      headers,
      body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
    });
    if (response instanceof Error) throw response;
    return response;
  }) as typeof fetch;
}

describe("Resend sender", () => {
  it("posts the email JSON with bearer auth and idempotency key", async () => {
    const captured: CapturedRequest[] = [];
    const sender = createResendSender(
      "re_fake_test_key",
      fakeFetch(new Response(JSON.stringify({ id: "email_123" }), { status: 200 }), captured),
    );

    const result = await sender.send(message, { idempotencyKey: "order-email/order_owner/abc" });
    expect(result).toEqual({ id: "email_123" });
    expect(captured).toHaveLength(1);
    expect(captured[0]).toEqual({
      url: RESEND_API_URL,
      method: "POST",
      headers: {
        Authorization: "Bearer re_fake_test_key",
        "Content-Type": "application/json",
        "Idempotency-Key": "order-email/order_owner/abc",
      },
      body: {
        from: message.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        reply_to: message.replyTo,
      },
    });
  });

  it("omits reply_to when no reply-to address is set", async () => {
    const captured: CapturedRequest[] = [];
    const sender = createResendSender(
      "re_fake_test_key",
      fakeFetch(new Response(JSON.stringify({ id: "email_2" }), { status: 200 }), captured),
    );
    await sender.send(
      {
        from: message.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      },
      { idempotencyKey: "key-2" },
    );
    expect(captured[0]!.body).not.toHaveProperty("reply_to");
  });

  it("surfaces the provider error message on non-2xx responses", async () => {
    const captured: CapturedRequest[] = [];
    const sender = createResendSender(
      "re_fake_test_key",
      fakeFetch(
        new Response(
          JSON.stringify({
            statusCode: 422,
            name: "validation_error",
            message: "Invalid `to` field",
          }),
          { status: 422 },
        ),
        captured,
      ),
    );
    await expect(sender.send(message, { idempotencyKey: "key-3" })).rejects.toThrow(
      "Invalid `to` field",
    );
  });

  it("falls back to the HTTP status when the error body is not JSON", async () => {
    const sender = createResendSender(
      "re_fake_test_key",
      fakeFetch(new Response("bad gateway", { status: 502 }), []),
    );
    await expect(sender.send(message, { idempotencyKey: "key-4" })).rejects.toThrow(
      "Email provider returned HTTP 502",
    );
  });

  it("fails on network errors and missing message ids", async () => {
    const offline = createResendSender(
      "re_fake_test_key",
      fakeFetch(new TypeError("network down"), []),
    );
    await expect(offline.send(message, { idempotencyKey: "key-5" })).rejects.toThrow(
      "Could not reach the email provider",
    );

    const noId = createResendSender(
      "re_fake_test_key",
      fakeFetch(new Response(JSON.stringify({}), { status: 200 }), []),
    );
    await expect(noId.send(message, { idempotencyKey: "key-6" })).rejects.toThrow(
      "did not include a message id",
    );
  });

  it("does not call fetch without an API key or with an invalid idempotency key", async () => {
    const captured: CapturedRequest[] = [];
    const noKey = createResendSender(
      "",
      fakeFetch(new Response(JSON.stringify({ id: "never" }), { status: 200 }), captured),
    );
    await expect(noKey.send(message, { idempotencyKey: "key-7" })).rejects.toThrow(
      "RESEND_API_KEY is not configured",
    );

    const sender = createResendSender(
      "re_fake_test_key",
      fakeFetch(new Response(JSON.stringify({ id: "never" }), { status: 200 }), captured),
    );
    await expect(sender.send(message, { idempotencyKey: "x".repeat(257) })).rejects.toThrow(
      "idempotency key",
    );
    expect(captured).toHaveLength(0);
  });
});
