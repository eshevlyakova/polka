export async function telegramCall(
  token: string,
  method: string,
  payload: object,
) {
  const response = await fetch(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    },
  );
  const result = (await response.json().catch(() => null)) as {
    ok?: boolean;
    description?: string;
  } | null;
  if (!response.ok || result?.ok !== true)
    throw new Error(
      result?.description
        ? `Telegram: ${result.description}`
        : `Telegram не принял запрос ${method}.`,
    );
}

export async function welcomeUser(
  token: string,
  chatId: number,
  messageId: number,
  appUrl: string,
) {
  const url = new URL(appUrl);
  if (url.protocol !== "https:") throw new Error("Mini App requires HTTPS");
  await telegramCall(token, "sendPhoto", {
    chat_id: chatId,
    photo: new URL("polka-welcome.jpg", url).href,
    caption:
      "Посмотри, что есть дома, выбери, что приготовить, или запиши, что уже съел.",
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "Открыть Полку",
            style: "success",
            web_app: { url: url.href },
          },
        ],
      ],
    },
  });
  // A failed deletion should never cause a second welcome message.
  await telegramCall(token, "deleteMessage", {
    chat_id: chatId,
    message_id: messageId,
  }).catch(() => {});
}
