export type NotificationChannel = "push" | "email" | "in_app";

export interface NotificationPayload {
  userId: string;
  channel: NotificationChannel;
  type: "new_subscriber" | "new_comment" | "video_ready" | "earnings_update";
  title: string;
  body: string;
  data?: Record<string, string>;
}

interface PushToken { token: string; platform: "ios" | "android" | "web" }

const ZYNU_API = "https://api.zynu.net/v1";

async function fetchPushTokens(userId: string, apiKey: string): Promise<PushToken[]> {
  const res = await fetch(`${ZYNU_API}/users/${userId}/push-tokens`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) return [];
  return (await res.json()) as PushToken[];
}

async function sendPushNotification(token: PushToken, payload: NotificationPayload): Promise<void> {
  await fetch(`${ZYNU_API}/internal/push/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: token.token, platform: token.platform, ...payload }),
  });
}

async function sendEmailNotification(payload: NotificationPayload, apiKey: string): Promise<void> {
  await fetch(`${ZYNU_API}/internal/email/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      userId: payload.userId,
      template: payload.type,
      subject: payload.title,
      vars: { body: payload.body, ...payload.data },
    }),
  });
}

async function createInAppNotification(payload: NotificationPayload, apiKey: string): Promise<void> {
  await fetch(`${ZYNU_API}/notifications`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ userId: payload.userId, type: payload.type, title: payload.title, body: payload.body }),
  });
}

export async function processNotificationJob(payload: NotificationPayload, apiKey: string): Promise<void> {
  const tasks: Promise<void>[] = [];

  if (payload.channel === "push" || payload.channel === "in_app") {
    const tokens = await fetchPushTokens(payload.userId, apiKey);
    tasks.push(...tokens.map(t => sendPushNotification(t, payload)));
  }

  if (payload.channel === "email") tasks.push(sendEmailNotification(payload, apiKey));
  tasks.push(createInAppNotification(payload, apiKey));

  await Promise.allSettled(tasks);
}
