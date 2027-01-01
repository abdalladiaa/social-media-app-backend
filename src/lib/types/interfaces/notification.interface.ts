export interface INotification {
  title: string;
  body: string;
}

export interface IPushNotification extends INotification {
  image?: string;
}

export interface INotificationProvider<
  TNotification extends INotification = INotification,
> {
  send(to: string, notification: TNotification): Promise<void>;
}

export interface IPushNotificationProvider
  extends INotificationProvider<IPushNotification>
{
  sendMany(to: string[], notification: IPushNotification): Promise<void>;
}
