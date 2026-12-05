import { quantityQuestion, type VoiceTurn } from "../../../../shared/voice";
import type { ReceiptLine } from "../../../../shared/receipt";

type Detail = "package" | "quantity" | "brand" | "fat";
function detail(question: string): Detail | undefined {
  if (
    /упаковк|одной пачке/iu.test(question) &&
    /вес|сколько|грамм|объём|размер/iu.test(question)
  )
    return "package";
  if (/бренд|марк|производител/iu.test(question)) return "brand";
  if (/жирност|процент/iu.test(question)) return "fat";
  if (/сколько|количеств|вес|грамм|объ[её]м|штук/iu.test(question))
    return "quantity";
}

export function planClarifications(
  items: ReceiptLine[],
  turns: VoiceTurn[],
  suggestion: string,
  candidate?: { text: string; product: unknown; field: unknown },
) {
  const hints = new Map<ReceiptLine, Detail[]>();
  function target(text: string) {
    const named = items.filter((item) => {
      const name = item.name.toLowerCase();
      return (
        text.toLowerCase().includes(name) ||
        text
          .toLowerCase()
          .includes(name.split(/\s/u)[0].replace(/[ояаыи]$/u, ""))
      );
    });
    return named.length === 1
      ? named[0]
      : (items.find((item) => text.startsWith(item.name + ":")) ??
          (items.length === 1 ? items[0] : undefined));
  }
  let question = "";
  let clarification = "";
  for (const item of items) {
    const missing = quantityQuestion([item]);
    const options = new Map<Detail, string>();
    if (missing) options.set(detail(missing)!, missing);
    const matchesItem = candidate?.product === item.name;
    const suggested = detail(suggestion);
    if (
      (suggested === "brand" || suggested === "fat") &&
      target(suggestion) === item
    )
      options.set(suggested, suggestion);
    if (
      matchesItem &&
      !suggestion &&
      (candidate.field === "brand" ||
        (candidate.field === "fat" && !/\d\s*%/u.test(item.name)))
    ) {
      options.set(
        candidate.field,
        candidate.field === "fat"
          ? `${item.name}: какая жирность?`
          : `${item.name}: какая марка?`,
      );
    }
    if (/^(?:молоко|творог|кефир|сметана|сливки|йогурт|ряженка)\s+\d+(?:[.,]\d+)?\s*%$/iu.test(item.name))
      options.set("brand", options.get("brand") ?? `${item.name}: помнишь марку?`);
    if (/\d\s*%/u.test(item.name)) options.delete("fat");
    const attempts = new Map<Detail, number>();
    const skipped = new Set<Detail>();
    for (let i = 0; i < turns.length - 1; i++) {
      const turn = turns[i];
      if (
        turn.role !== "assistant" ||
        target(turn.content) !== item ||
        turns[i + 1].role !== "user"
      )
        continue;
      const field = detail(turn.content);
      if (!field) continue;
      const reply = turns[i + 1].content;
      attempts.set(field, (attempts.get(field) ?? 0) + 1);
      if (
        /не знаю|не помню|пропус[кт]|неважно|без разницы|давай потом/iu.test(
          reply,
        )
      )
        skipped.add(field);
      if (field === "fat" && !/\d\s*%/u.test(item.name))
        options.set(field, turn.content);
      if (field === "brand") {
        const waiting =
          /не знаю|не помню|посмотрю|погоди|подожди|секунд|потом|пропус|(?:ещё|еще) есть/iu.test(
            reply,
          );
        const other = target(reply);
        if (waiting || (other && other !== item))
          options.set(field, turn.content);
        else if (
          item.name.toLowerCase().includes(
            reply
              .toLowerCase()
              .replace(/[.!?]+$/u, "")
              .trim(),
          )
        ) {
          options.delete(field);
          skipped.delete(field);
        }
      }
    }
    for (const [field, first] of options) {
      const count = attempts.get(field) ?? 0;
      if (skipped.has(field) || count >= 3) {
        hints.set(item, [...(hints.get(item) ?? []), field]);
        continue;
      }
      if (question) continue;
      clarification = first;
      if (
        candidate?.text &&
        matchesItem &&
        candidate.field === field &&
        (!detail(candidate.text) || detail(candidate.text) === field) &&
        !(field === "fat" && /\d\s*%/u.test(item.name))
      ) {
        question = candidate.text;
        continue;
      }
      if (!count) {
        question = first;
        continue;
      }
      const name = item.name;
      const phrases: Record<Detail, string[]> = {
        fat: [
          `${name}: помнишь жирность?`,
          `${name}: какой процент указан на упаковке? Можно оставить на потом.`,
        ],
        brand: [
          `${name}: помнишь марку?`,
          `${name}: какая марка на упаковке? Можно уточнить позже.`,
        ],
        package: [
          `${name}: какой размер у одной упаковки?`,
          `${name}: сколько примерно в одной упаковке? Можно уточнить позже.`,
        ],
        quantity: [
          `${name}: примерно сколько осталось?`,
          `${name}: какое количество запишем? Если неудобно, уточним в конце.`,
        ],
      };
      question = phrases[field][count - 1];
    }
  }
  return { question, hints, clarification };
}
