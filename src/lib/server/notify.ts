import "server-only";

/** Messages to the owner's own Telegram chat. Both variables must be set, otherwise nothing is sent. */
const telegramEnabled = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);

/** Best effort: a failed message never breaks the request that caused it. */
export async function notifyOwner(text: string) {
  if (!telegramEnabled()) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Plain text on purpose: names typed by visitors must not be read as markup.
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: text.slice(0, 3500), link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) console.warn("[notify] Telegram answered", res.status);
  } catch (err) {
    // The error can carry the request address, which holds the bot token, so only its name is logged.
    console.warn("[notify] could not reach Telegram", err instanceof Error ? err.name : "");
  }
}
