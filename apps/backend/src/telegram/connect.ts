import { webhookPath, webhookSecret } from "./webhook";
import { telegramCall } from "../../../../shared/telegramWelcome";

// Run explicitly from the deployed container, after applying migrations.
async function connect() {
  const { BOT_TOKEN, APP_ORIGIN } = process.env;
  if (!BOT_TOKEN) throw new Error("В Timeweb не задан BOT_TOKEN.");
  if (!APP_ORIGIN) throw new Error("В Timeweb не задан APP_ORIGIN.");
  const url = new URL(webhookPath, APP_ORIGIN);
  if (url.protocol !== "https:")
    throw new Error("APP_ORIGIN должен начинаться с https://.");
  const photo = await fetch(new URL("/polka-welcome.jpg", url), {
    method: "HEAD",
    signal: AbortSignal.timeout(10000),
  });
  if (!photo.ok) throw new Error(`Картинка недоступна: HTTP ${photo.status}.`);
  if (!photo.headers.get("Content-Type")?.startsWith("image/jpeg"))
    throw new Error("Сервер отдаёт картинку не как image/jpeg.");
  await telegramCall(BOT_TOKEN, "setWebhook", {
    url: url.href,
    secret_token: webhookSecret(BOT_TOKEN),
    allowed_updates: ["message"],
  });
  console.log("Webhook подключён:", url.href);
  await telegramCall(BOT_TOKEN, "setChatMenuButton", {
    menu_button: { type: "default" },
  });
  console.log("Кнопка Mini App у поля ввода сброшена.");
}
connect().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Не удалось подключить webhook.",
  );
  process.exitCode = 1;
});
