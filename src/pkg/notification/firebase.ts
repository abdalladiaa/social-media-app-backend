import { getMessaging, type Message } from "firebase-admin/messaging";
import type {
  IPushNotification,
  IPushNotificationProvider,
} from "../../lib/types/interfaces/notification.interface.js";
import admin, { type App } from "firebase-admin";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
export class FirebaseProvider
  implements IPushNotificationProvider
{
  private readonly client: App;

  constructor(serviceAccountPath: string) {
    const file = readFileSync(resolve(serviceAccountPath), "utf-8");

    const serviceAccount = JSON.parse(file) as admin.ServiceAccount;
    this.client = admin.initializeApp({
      credential: admin.cert(serviceAccount),
    });
  }

  async send(to: string, notification: IPushNotification): Promise<void> {
    const message: Message = {
      token: to,
      notification: {
        title: notification.title,
        body: notification.body,
        ...(notification.image ? { imageUrl: notification.image } : {}),
      },
    };
    await getMessaging(this.client).send(message);
  }

  async sendMany(
    tokens: string[],
    notification: IPushNotification,
  ): Promise<void> {
    await Promise.all(tokens.map((token) => this.send(token, notification)));
  }
}
