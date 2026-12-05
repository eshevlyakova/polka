import type { Food } from "./model";
export type Measure = {
  id: string;
  label: string;
  grams: number;
  approximate: boolean;
  size?: "small" | "medium";
};
const gram: Measure = { id: "g", label: "г", grams: 1, approximate: false };
/** Household estimates; not a universal grams-per-spoon conversion. See MEASUREMENTS.md. */
export function foodMeasures(food?: Pick<Food, "id" | "name">): Measure[] {
  if (!food) return [gram];
  const n = food.name.toLocaleLowerCase("ru");
  const processed = /консерв|маринов|суш[её]н|сок|паста|пюре|соус|заморож|йогурт|творог|напиток|смузи|сироп|морожен|конфет|шоколад|компот|джем|варень|конфитюр|мармелад|цукат|батончик|десерт|печень|смесь|приправ/;
  if (!processed.test(n)) {
    const vegetable = /огур/.test(n)
      ? {
          grams: /длинноплод/.test(n) ? 300 : 100,
          size: /длинноплод/.test(n) ? ("medium" as const) : ("small" as const),
        }
      : /помидор|томат/.test(n)
        ? {
            grams: /черри/.test(n) ? 15 : 150,
            size: /черри/.test(n) ? ("small" as const) : ("medium" as const),
          }
        : /морков/.test(n)
          ? { grams: 80, size: "medium" as const }
          : /картоф|лук репчат|перец слад|перец болгар/.test(n)
            ? { grams: 150, size: "medium" as const }
            : null;
    if (vegetable)
      return [
        gram,
        { id: "piece", label: "шт.", approximate: true, ...vegetable },
      ];
  }
  const producePieces: Array<{
    match: RegExp;
    grams: number;
    size: Measure["size"];
  }> = [
    { match: /яблок/, grams: 182, size: "medium" },
    { match: /груш/, grams: 166, size: "medium" },
    { match: /апельсин/, grams: 154, size: "medium" },
    { match: /мандарин/, grams: 109, size: "small" },
    { match: /лимон/, grams: 58, size: "small" },
    { match: /лайм/, grams: 67, size: "small" },
    { match: /киви/, grams: 74, size: "small" },
    { match: /авокад/, grams: 136, size: "medium" },
    { match: /персик|нектарин/, grams: 145, size: "medium" },
    { match: /(?:^|\s)слив(?:а|ы|у|е|ой)(?=$|\s|[,·])/, grams: 75, size: "small" },
    { match: /шампиньон/, grams: 18, size: "small" },
    { match: /редис/, grams: 15, size: "small" },
    { match: /кабач/, grams: 200, size: "medium" },
    { match: /батат/, grams: 130, size: "medium" },
    { match: /сельдерей/, grams: 40, size: "medium" },
    { match: /спаржа/, grams: 16, size: "small" },
    { match: /лук зел[её]н/, grams: 15, size: "small" },
    { match: /кукуруз/, grams: 90, size: "medium" },
  ];
  const producePiece = processed.test(n)
    ? undefined
    : producePieces.find(({ match }) => match.test(n));
  if (producePiece)
    return [
      gram,
      {
        id: "piece",
        label: "шт.",
        grams: producePiece.grams,
        approximate: true,
        size: producePiece.size,
      },
    ];
  if (!processed.test(n) && /виноград|клубник/.test(n))
    return [
      gram,
      {
        id: "cup",
        label: "стак. 240 мл",
        grams: 150,
        approximate: true,
      },
    ];
  if ((food.id === "milk" || /молок[оа]/.test(n)) && !processed.test(n) && !/сух|сгущ|порош|каша|хлопья|коктейль/.test(n))
    return [gram, { id: "ml", label: "мл", grams: 1.03, approximate: true }];
  if (food.id === "oil" || /масло.*(?:растит|оливк|подсол)/.test(n))
    return [
      gram,
      { id: "tbsp", label: "ст. л.", grams: 14, approximate: true },
      { id: "tsp", label: "ч. л.", grams: 14 / 3, approximate: true },
      { id: "ml", label: "мл", grams: 14 / 15, approximate: true },
    ];
  if (!processed.test(n) && (food.id === "egg" || /яйц|яиц/.test(n)))
    return [gram, { id: "piece", label: "шт.", grams: /перепел/.test(n) ? 9 : 50, approximate: true }];
  if (!processed.test(n) && (food.id === "banana" || /банан/.test(n)))
    return [gram, { id: "piece", label: "шт.", grams: 126, approximate: true }];
  if (food.id === "oats" || /овсян|хлопья овся/.test(n))
    return [
      gram,
      { id: "cup", label: "стак. 240 мл", grams: 113, approximate: true },
      { id: "tbsp", label: "ст. л.", grams: 113 / 16, approximate: true },
    ];
  if (food.id === "rice" || /рис.*сух/.test(n))
    return [
      gram,
      { id: "cup", label: "стак. 240 мл", grams: 198, approximate: true },
    ];
  return [gram];
}
