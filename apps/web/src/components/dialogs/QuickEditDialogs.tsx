import { Select } from "../Select";
import { Modal } from "../ui";
import { DateInput } from "../DateInput";
import { inputNumber } from "../../domain/input";
import { useState } from "react";
import { defaultMeasure, foodMeasures } from "../../domain/measures";
import type { PantryItem } from "../../domain/model";
import type { AppController } from "../../hooks/useAppController";

function PantryQuantityForm({ app, product }: { app: AppController; product: PantryItem }) {
  const food = app.catalog.find((item) => item.id === product.foodId);
  const measures = foodMeasures(food);
  const initial = defaultMeasure(food, product.grams);
  const [unit, setUnit] = useState(initial.id);
  const [quantity, setQuantity] = useState(String(product.grams / initial.grams));
  const measure = measures.find((item) => item.id === unit) ?? measures[0];
  return (
    <form onSubmit={app.form(async (data) => {
      const grams = inputNumber(data, "quantity", 0.0001) * measure.grams;
      if (!Number.isFinite(grams) || grams > 100_000) throw new Error("Укажи количество не более 100 кг.");
      await app.commit({ ...app.state, pantry: app.state.pantry.map((item) => item.id === product.id ? { ...item, grams } : item) });
      app.setEditingPantryId(null);
    })}>
      <label>
        Сколько осталось?
        <div className="intake-amount-control">
          <input type="number" name="quantity" min="0.0001" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
          <Select aria-label="Единица количества" value={unit} onChange={(event) => {
            const next = measures.find((item) => item.id === event.target.value)!;
            if (quantity) setQuantity(String(Number((Number(quantity) * measure.grams / next.grams).toFixed(6))));
            setUnit(next.id);
          }}>
            {measures.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </Select>
        </div>
      </label>
      {measure.approximate && quantity && <p className="intake-measure-note">≈ {Math.round(Number(quantity) * measure.grams).toLocaleString("ru")} г</p>}
      <button className="primary">Сохранить изменения</button>
    </form>
  );
}
export function QuickEditDialogs({ app }: { app: AppController }) {
  const {
    state,
    editingPantryId,
    setEditingPantryId,
    editingEntryId,
    setEditingEntryId,
    commit,
    form,
    foodName,
  } = app;
  const product = state.pantry.find((p) => p.id === editingPantryId);
  const entry = state.diary.find((e) => e.id === editingEntryId);
  return (
    <>
      {product && (
        <Modal
          title={foodName(product.foodId)}
          onClose={() => setEditingPantryId(null)}
        >
          <PantryQuantityForm key={product.id} app={app} product={product} />
        </Modal>
      )}
      {entry && (
        <Modal title="Изменить запись" onClose={() => setEditingEntryId(null)}>
          <form
            onSubmit={form(async (d) => {
              const name = String(d.get("name")).trim();
              if (!name) throw new Error("Укажи название");
              await commit({
                ...state,
                diary: state.diary.map((e) =>
                  e.id === entry.id
                    ? {
                        ...e,
                        name,
                        meal: String(d.get("meal")),
                        date: String(d.get("date")),
                      }
                    : e,
                ),
              });
              setEditingEntryId(null);
            })}
          >
            <label>
              Название
              <input
                name="name"
                defaultValue={entry.name}
                maxLength={80}
                required
              />
            </label>
            <label>
              Приём пищи
              <Select name="meal" defaultValue={entry.meal}>
                <option>Завтрак</option>
                <option>Обед</option>
                <option>Ужин</option>
                <option>Перекус</option>
              </Select>
            </label>
            <label>
              Дата
              <DateInput value={entry.date} />
            </label>
            <button className="primary">Сохранить изменения</button>
          </form>
        </Modal>
      )}
    </>
  );
}
