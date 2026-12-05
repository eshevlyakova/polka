import type { ReceiptLine, ReceiptUnit } from "../../../../shared/receipt";
import type { VoiceTurn } from "../../../../shared/voice";

const percent = /(\d{1,2}(?:[.,]\d+)?)\s*(?:%|процент[а-я]*)/iu;

function spokenFat(answer: string) {
  const words: Record<string, string> = { ноль:"0", один:"1", одна:"1", два:"2", две:"2", три:"3", четыре:"4", пять:"5", шесть:"6", семь:"7", восемь:"8", девять:"9", десять:"10" };
  const number = answer.replace(/[а-яё]+/giu, word => words[word] ?? word)
    .replace(/(\d+)\s+(?:и|целых|целая)\s+(\d)(?:\s+десятых)?/u, "$1,$2")
    .replace(/(\d+)\s+с половиной/u, "$1,5");
  return number.match(percent) ?? number.match(/^(\d{1,2}(?:[.,]\d+)?)[.!]?$/u);
}

function spokenAmount(answer: string) {
  answer = answer
    .toLowerCase()
    .replace(/^(?:(?:ну|примерно|около|где-то|наверное|да|нет)[, ]+)+/u, "")
    .replace(/^(?:половина|половину)\s+|^пол[- ]?(?=кило|литр)/u, "0,5 ")
    .replace(/^четверть\s+/u, "0,25 ")
    .replace(/^килограмм с половиной/u, "1,5 кг")
    .replace(/^(два|две|три|четыре|\d+) с половиной /u, (_, n: string) => {
      const counts: Record<string, number> = {
        два: 2,
        две: 2,
        три: 3,
        четыре: 4,
      };
      return String((counts[n] ?? Number(n)) + 0.5) + " ";
    });
  const match =
    /^(?:(\d+(?:[.,]\d+)?|один|одна|одно|два|две|три|четыре|полтора|полторы)\s*)?(килограмм[а-я]*|кило|кг|грамм[а-я]*|гр?|миллилитр[а-я]*|мл|литр[а-я]*|л|штук[а-я]*|шт)[.!\s]*$/iu.exec(
      answer,
    );
  if (!match) return;
  const words: Record<string, number> = {
    один: 1,
    одна: 1,
    одно: 1,
    два: 2,
    две: 2,
    три: 3,
    четыре: 4,
    полтора: 1.5,
    полторы: 1.5,
  };
  const quantity = match[1]
    ? (words[match[1]] ?? Number(match[1].replace(",", ".")))
    : 1;
  const unit: ReceiptUnit = /^(кил|кг)/u.test(match[2])
    ? "kg"
    : /^(мл|мил)/u.test(match[2])
      ? "ml"
      : /^л/u.test(match[2])
        ? "l"
        : /^шт/u.test(match[2])
          ? "pcs"
          : "g";
  if (
    quantity > 0 &&
    quantity * (unit === "kg" || unit === "l" ? 1000 : 1) <= 100000
  )
    return { quantity, unit };
}

// Associate short answers with the product in the actual spoken question.
export function reconcileSpokenDetails(
  items: ReceiptLine[],
  turns: VoiceTurn[],
) {
  const stems = items.map((item) =>
    item.name
      .toLowerCase()
      .split(/\s/u)[0]
      .replace(/[оаяыиь]$/u, ""),
  );
  function mentions(text: string, index: number) {
    return text.toLowerCase().includes(stems[index]);
  }
  let pendingFat = "";

  items.forEach((item, index) => {
    let statedFat = "";
    let amount: ReturnType<typeof spokenAmount>;
    let packageAnswer = false;
    let unresolved: "quantity" | "package" | undefined;
    let fatQuestion = "";
    for (let i = 0; i < turns.length; i++) {
      const turn = turns[i];
      if (turn.role !== "user") continue;
      const question =
        turns[i - 1]?.role === "assistant" ? turns[i - 1].content : "";
      const addressed =
        mentions(question, index) &&
        stems.filter((_, n) => mentions(question, n)).length === 1;
      const answer = turn.content.toLowerCase().trim();
      const namesProduct = mentions(answer, index);
      if (namesProduct && stems.filter((_, n) => mentions(answer, n)).length === 1) {
        const pieces = answer.match(/^(?:у меня )?[а-яё -]+?\s+(\d{1,3})\s*(?:шт\.?|штук[аи]?)[.! ]*$/iu);
        if (pieces && Number(pieces[1]) > 0) {
          amount = {quantity: Number(pieces[1]), unit: "pcs"};
          packageAnswer = false;
          unresolved = undefined;
        }
      }
      if (namesProduct) {
        // A later explicit correction takes precedence over an earlier short answer.
        if (
          /(?:килограмм|литр|грамм|\d\s*(?:кг|мл|г|л)(?![а-я]))/iu.test(answer)
        ) {
          amount = undefined;
          unresolved = undefined;
        }
        for (const phrase of answer.split(/\s+и\s+|[,;](?!\d)/u)) {
          if (
            mentions(phrase, index) &&
            stems.filter((_, n) => mentions(phrase, n)).length === 1
          ) {
            const fat = phrase.match(percent);
            if (fat) statedFat = fat[1];
          }
        }
      }
      if (!addressed && !(items.length === 1 && question)) continue;
      if (/сколько|вес|объ[её]м|количество|размер/iu.test(question)) {
        const direct = spokenAmount(answer);
        if (direct) {
          amount = direct;
          unresolved = undefined;
          packageAnswer = /упаковк/iu.test(question);
        } else if (
          /^(?:сейчас|посмотрю|подожди|секунду|не знаю|не помню|пропусти|давай потом)[.!?, ]*$/iu.test(
            answer,
          ) &&
          !amount
        ) {
          unresolved = /упаковк/iu.test(question) ? "package" : "quantity";
        }
      }
      if (/жирност|процент/iu.test(question)) {
        const fat = spokenFat(answer);
        if (fat && !stems.some((_, n) => n !== index && mentions(answer, n)))
          statedFat = fat[1];
        fatQuestion =
          /не знаю|не помню|пропус[кт]|неважно|без разницы/iu.test(answer) ||
          statedFat ||
          /бренд|марк/iu.test(question)
            ? ""
            : question;
      }
    }
    if (unresolved === "package") {
      item.packageSize = null;
      item.packageUnit = null;
    } else if (unresolved === "quantity") {
      item.quantity = null;
      item.unit = null;
    }
    if (amount) {
      if (packageAnswer && item.unit === "pcs") {
        item.packageSize = amount.quantity;
        item.packageUnit = amount.unit;
      } else if (!packageAnswer) {
        Object.assign(item, amount, { packageSize: null, packageUnit: null });
      }
    }
    item.name = item.name.replace(/\s*\d+(?:[.,]\d+)?\s*%/gu, "").trim();
    if (statedFat) item.name += " " + statedFat.replace(".", ",") + "%";
    else if (fatQuestion) pendingFat ||= fatQuestion;
  });
  return { pendingFat };
}
