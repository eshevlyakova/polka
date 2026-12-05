import { AiError } from "../../../../shared/aiRecipes";

/** Short clarification replies only; credentials and provider errors stay on the server. */
export async function speakQuestion(
  value: unknown,
  speechKitKey: string | undefined,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
) {
  const text = (value as { text?: unknown } | null)?.text;
  if (typeof text !== "string" || !text.trim() || text.length > 400)
    throw new AiError("Не удалось прочитать уточнение.");
  if (!speechKitKey?.trim())
    throw new AiError(
      "Не удалось озвучить вопрос. Его можно прочитать на экране.",
      503,
    );
  try {
    const timeout = AbortSignal.timeout(30000);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const response = await fetcher(
      "https://tts.api.cloud.yandex.net/tts/v3/utteranceSynthesis",
      {
        method: "POST",
        headers: {
          Authorization: `Api-Key ${speechKitKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text.trim(),
          model: "livetts",
          hints: [{ voice: "sergey" }],
          outputAudioSpec: { containerAudio: { containerAudioType: "MP3" } },
          unsafeMode: text.trim().length > 250,
        }),
        signal: requestSignal,
      },
    );
    if (!response.ok) throw new Error();
    const payload = (await response.text()).trim();
    let binary = "";
    for (const line of payload.split(/\r?\n/u).filter(Boolean)) {
      const frame = JSON.parse(line);
      if (frame.error) throw new Error();
      const chunk = (frame.result ?? frame).audioChunk?.data;
      if (typeof chunk === "string") binary += atob(chunk);
      if (binary.length > 1_000_000) throw new Error();
    }
    if (!binary.length) throw new Error();
    return { audio: btoa(binary) };
  } catch {
    throw new AiError(
      "Не удалось озвучить вопрос. Попробуй включить звук ещё раз.",
      502,
    );
  }
}
