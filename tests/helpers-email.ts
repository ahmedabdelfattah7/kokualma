import type { EmailMessage, EmailSendOptions, EmailSender, EmailSendResult } from "@/server/email";

export interface FakeSenderCall {
  message: EmailMessage;
  options: EmailSendOptions;
}

export interface FakeSenderConfig {
  /** Return an error string to make this send fail; return null/undefined to succeed. */
  fail?: (
    message: EmailMessage,
    options: EmailSendOptions,
    callNumber: number,
  ) => string | null | undefined;
}

/**
 * In-test sender. Never touches the network and never sends real email.
 * Records every call so tests can inspect recipients, bodies and idempotency keys.
 */
export function createFakeSender(config: FakeSenderConfig = {}): {
  sender: EmailSender;
  calls: FakeSenderCall[];
} {
  const calls: FakeSenderCall[] = [];
  const sender: EmailSender = {
    async send(message: EmailMessage, options: EmailSendOptions): Promise<EmailSendResult> {
      calls.push({ message, options });
      const failure = config.fail?.(message, options, calls.length);
      if (failure) throw new Error(failure);
      return { id: `fake-email-${calls.length}` };
    },
  };
  return { sender, calls };
}
