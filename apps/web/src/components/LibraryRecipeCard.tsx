import { Clock3, ShoppingBasket } from "lucide-react";
import { RecipeRated, RecipeRating } from "./RecipeRating";
import type { RecipeFeedback } from "../../../../shared/model";
import {
  libraryCategories,
  type LibraryCard,
} from "../../../../shared/recipeLibrary";
export function LibraryRecipeCard({
  recipe,
  onOpen,
  onRate,
  disabled,
  leaving = false,
  rated = false,
}: {
  recipe: LibraryCard;
  onOpen: (recipe: LibraryCard) => void;
  onRate?: (rating: RecipeFeedback["rating"]) => void;
  disabled?: boolean;
  leaving?: boolean;
  rated?: boolean;
}) {
  return (
    <article
      className={`rated-recipe-card ${leaving ? "is-dismissing" : ""}`}
      inert={leaving || undefined}
      aria-hidden={leaving || undefined}
    >
      <button
        type="button"
        className="library-card"
        onClick={() => onOpen(recipe)}
      >
        <span className="library-card-meta">
          <span>{libraryCategories[recipe.category] ?? "Рецепт"}</span>
          <span>
            <Clock3 size={13} />
            {recipe.minutes === null
              ? "Время не указано"
              : `${recipe.estimatedMinutes ? "≈ " : ""}${recipe.minutes} мин`}
          </span>
        </span>
        <strong>{recipe.name}</strong>
        <p>{recipe.summary}</p>
        <span className="library-card-footer">
          <span>
            {recipe.perServing
              ? `${Math.round(recipe.perServing.kcal)} ккал / порция`
              : "КБЖУ — после подготовки"}
          </span>
          
        </span>
        {recipe.stockMatches > 0 && (
          <span className="library-stock">
            <ShoppingBasket size={13} />
            На полке: {recipe.stockMatches} из {recipe.ingredients.length}{" "}
            ингредиентов
          </span>
        )}
      </button>
      {onRate && !rated && (
        <RecipeRating name={recipe.name} disabled={disabled} onRate={onRate} />
      )}
      {rated && <RecipeRated />}
    </article>
  );
}
