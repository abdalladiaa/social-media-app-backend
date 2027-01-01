import { EventEmitter } from "node:events";
import { logger } from "../../pkg/log/logger.js";
import { nodeMailerProvider } from "./init.js";

interface ISendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export const sendEmailEvent = new EventEmitter();

sendEmailEvent.on(
  "send-email",
  async ({ to, subject, html }: ISendEmailOptions) => {
    try {
      await nodeMailerProvider.send(to, { title: subject, body: html });
    } catch (err) {
      logger.error("Email send failed", {
        to,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  },
);
