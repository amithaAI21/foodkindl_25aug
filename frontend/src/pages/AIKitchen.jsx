import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChefHat,
  Clock3,
  Lightbulb,
  Plus,
  Search,
  Sparkles,
  Users,
  Utensils,
  X,
} from "lucide-react";
import axios from "axios";
import { useMemo, useRef, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import AIRecipeSearch from "../components/AIRecipeSearch";
import GroceryCompareOptions from "../components/GroceryCompareOptions";
import "../styles/ai_kitchen.css";
import "../styles/ai_kitchen_editorial.css";
import ShareExperience from "../components/ShareExperience";


// Separate, bookmarkable pages. In App.jsx, use path="/ai-kitchen/*".
const KITCHEN_BASE = "/ai-kitchen";
const KITCHEN_ROUTES = {
  ingredients: KITCHEN_BASE + "/ingredients",
  discover: KITCHEN_BASE + "/search",
};

function withoutMode(search) {
  const params = new URLSearchParams(search);
  params.delete("mode");
  const value = params.toString();
  return value ? "?" + value : "";
}

// Anonymous requests use the existing API base URL, but bypass the app's
// authenticated Axios interceptors (including automatic login redirects).
const guestApi = axios.create({
  baseURL: api.defaults?.baseURL,
  timeout: 300000,
  withCredentials: false,
  headers: { Accept: "application/json", "Content-Type": "application/json" },
});

function recipeClient(isGuest) {
  return isGuest ? guestApi : api;
}

function recipeError(error) {
  const status = error?.response?.status;
  if (status === 429) return "You have reached the recipe request limit. Please try again later.";
  if (status === 401 || status === 403) return "This recipe service is not available for this session yet. Please try again or sign in.";
  if (status === 402 || status === 503) return "The AI recipe service is temporarily unavailable. Please try again later.";
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") return "FoodKindl AI is taking longer than expected. Please try again.";
  if (status === 400 && typeof error?.response?.data?.detail === "string") return error.response.data.detail.slice(0, 300);
  if (!error?.response) return "Unable to reach FoodKindl. Please check your connection and try again.";
  return "FoodKindl AI could not create a recipe right now. Please try again.";
}

function isRecipe(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function asText(value) {
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (value && typeof value === "object") {
    const entry = value.name ?? value.ingredient ?? value.item ?? value.text ?? value.instruction;
    return typeof entry === "string" ? entry.trim() : "";
  }
  return "";
}

function asList(value) {
  if (Array.isArray(value)) return value.map(asText).filter(Boolean);
  return typeof value === "string" && value.trim() ? [value.trim()] : [];
}

function normalizeRecipe(value) {
  const copy = { ...value };
  for (const key of ["ingredients_used", "optional_ingredients", "unused_ingredients", "steps", "tips"]) {
    copy[key] = asList(value[key]);
  }
  for (const key of ["title", "description", "reason", "prep_time", "cook_time", "servings", "serving_suggestion", "food_safety"]) {
    copy[key] = asText(value[key]);
  }
  const rawMatch = value.match_percentage;
  const match = Number(rawMatch);
  copy.match_percentage = rawMatch != null && rawMatch !== "" && Number.isFinite(match) && match >= 0 && match <= 100
    ? match : undefined;
  return copy;
}

// Only basic text recipe search for guests. The original AIRecipeSearch
// (including any member-only video features) is preserved for signed-in users.
function GuestDishSearch() {
  const [query, setQuery] = useState("");
  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef(null);

  useEffect(() => () => controller.current?.abort(), []);

  async function search(event) {
    event.preventDefault();
    if (controller.current) return;
    const dish = query.trim();
    if (!dish || dish.length > 100) {
      setError("Enter a dish name of 100 characters or fewer.");
      return;
    }
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setError("");
    setRecipe(null);
    try {
      const response = await guestApi.post("/ai/recipe/", { query: dish }, {
        signal: request.signal,
        headers: { Authorization: null },
      });
      if (request.signal.aborted) return;
      if (!isRecipe(response.data?.recipe)) {
        setError("FoodKindl AI did not return a recipe. Please retry.");
        return;
      }
      const result = normalizeRecipe(response.data.recipe);
      setRecipe({
        ...result,
        title: result.title || dish,
        ingredients: asList(response.data.recipe.ingredients),
      });
    } catch (err) {
      if (!request.signal.aborted && !axios.isCancel(err)) setError(recipeError(err));
    } finally {
      if (controller.current === request) {
        controller.current = null;
        if (!request.signal.aborted) setBusy(false);
      }
    }
  }

  function chooseExample(dish) {
    if (busy) return;
    setQuery(dish);
    setError("");
    setRecipe(null);
  }

  return (
    <section className="foodkindl-ai" aria-label="Search any recipe">
      <form className="foodkindl-ai-search" onSubmit={search} aria-busy={busy}>
        <div className="foodkindl-ai-search-input">
          <Search size={21} aria-hidden="true" />
          <input
            type="search"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="What do you want to cook? Try Egg Bhurji..."
            disabled={busy}
            aria-label="Dish name"
            required
            autoComplete="off"
          />
        </div>
        <button type="submit" className="foodkindl-ai-generate" disabled={busy || !query.trim()}>
          <Sparkles size={18} aria-hidden="true" />
          {busy ? "Creating..." : "Create Recipe"}
        </button>
      </form>

      <div className="foodkindl-ai-suggestions">
        <span>Try</span>
        {["Egg Bhurji", "Kerala Fish Curry", "Avial", "Paneer Butter Masala"].map((dish) => (
          <button type="button" key={dish} disabled={busy} onClick={() => chooseExample(dish)}>
            {dish}
          </button>
        ))}
      </div>

      {error && <div className="foodkindl-ai-error" role="alert">{error}</div>}
      {busy && (
        <div className="foodkindl-ai-loading" role="status">
          <div className="foodkindl-ai-loading-icon"><Sparkles size={24} /></div>
          <div>
            <strong>Preparing your recipe</strong>
            <span>Creating ingredients, instructions and cooking tips.</span>
          </div>
        </div>
      )}

      {recipe && (
        <article className="foodkindl-recipe" aria-live="polite">
          <header className="foodkindl-recipe-header">
            <div className="foodkindl-recipe-header-content">
              <div>
                <div className="foodkindl-recipe-label"><ChefHat size={17} /> AI Recipe</div>
                <h2>{recipe.title}</h2>
                {recipe.description && <p>{recipe.description}</p>}
              </div>
              <Link className="foodkindl-recipe-share" to="/login">Sign in for member features</Link>
            </div>
          </header>

          {(recipe.prep_time || recipe.cook_time || recipe.servings) && (
            <div className="foodkindl-recipe-meta">
              {recipe.prep_time && (
                <div className="foodkindl-recipe-meta-item">
                  <div className="foodkindl-recipe-meta-icon"><Clock3 size={18} /></div>
                  <div><small>Preparation</small><strong>{recipe.prep_time}</strong></div>
                </div>
              )}
              {recipe.cook_time && (
                <div className="foodkindl-recipe-meta-item">
                  <div className="foodkindl-recipe-meta-icon"><Utensils size={18} /></div>
                  <div><small>Cooking</small><strong>{recipe.cook_time}</strong></div>
                </div>
              )}
              {recipe.servings && (
                <div className="foodkindl-recipe-meta-item">
                  <div className="foodkindl-recipe-meta-icon"><Users size={18} /></div>
                  <div><small>Servings</small><strong>{recipe.servings}</strong></div>
                </div>
              )}
            </div>
          )}

          <section className="foodkindl-recipe-section">
            <div className="foodkindl-recipe-section-heading">
              <div><h3>Ingredients</h3><p>Everything you need before cooking.</p></div>
            </div>
            <div className="foodkindl-ingredients">
              {recipe.ingredients.length ? recipe.ingredients.map((item, index) => (
                <div className="foodkindl-ingredient" key={index}>
                  <span className="foodkindl-ingredient-dot" />
                  <span>{item}</span>
                </div>
              )) : <p>No ingredients were returned. Please create the recipe again.</p>}
            </div>
          </section>

          <section className="foodkindl-recipe-section">
            <div className="foodkindl-recipe-section-heading">
              <div><h3>How to make it</h3><p>Follow the steps in sequence.</p></div>
            </div>
            <div className="foodkindl-steps">
              {recipe.steps.length ? recipe.steps.map((step, index) => (
                <div className="foodkindl-step" key={index}>
                  <div className="foodkindl-step-number">{index + 1}</div>
                  <p>{step.replace(/^\s*(?:step\s+)?(\d+)\s*[.)\-:]\s+/i, (prefix, number) => Number(number) === index + 1 ? "" : prefix)}</p>
                </div>
              )) : <p>No cooking steps were returned. Please create the recipe again.</p>}
            </div>
          </section>

          <div className="foodkindl-recipe-notes">
            {recipe.tips.length > 0 && (
              <div className="foodkindl-recipe-note foodkindl-tip">
                <Lightbulb size={20} />
                <div>
                  <strong>FoodKindl Chef Tips</strong>
                  {recipe.tips.map((tip, index) => <p key={index}>{tip}</p>)}
                </div>
              </div>
            )}
            <div className="foodkindl-recipe-note foodkindl-safety">
              <ChefHat size={20} />
              <div>
                <strong>Food Safety</strong>
                {recipe.food_safety && <p>{recipe.food_safety}</p>}
                <p>AI-generated recipes are suggestions. Check ingredients and instructions before cooking.</p>
              </div>
            </div>
          </div>
          {recipe.steps.length > 0 && (
            <div className="ak-pantry-shopping">
              <Link className="ai-simple-back" to="/login">
                Sign in to share your experience
              </Link>
            </div>
          )}
        </article>
      )}
    </section>
  );
}

export default function AIKitchen() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isGuest = !user;
  // =========================================================
  // MODE
  // =========================================================
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "");
  const legacyMode = new URLSearchParams(location.search).get("mode");
  const legacyTab =
    pathname === KITCHEN_BASE &&
    (legacyMode === "ingredients" || legacyMode === "discover")
      ? legacyMode
      : null;
  const activeTab =
    pathname === KITCHEN_ROUTES.ingredients
      ? "ingredients"
      : pathname === KITCHEN_ROUTES.discover
        ? "discover"
        : legacyTab;

  // Old links such as /ai-kitchen?mode=discover still work.
  useEffect(() => {
    if (legacyTab) {
      navigate(
        { pathname: KITCHEN_ROUTES[legacyTab], search: withoutMode(location.search) },
        { replace: true },
      );
    }
  }, [legacyTab, location.search, navigate]);

  // Open each screen at the top, instead of leaving the user at the last
  // scroll position of the other recipe screen.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [activeTab]);

  function openMode(mode) {
    const destination = KITCHEN_ROUTES[mode];
    if (destination) {
      navigate({ pathname: destination, search: withoutMode(location.search) });
    }
  }

  function goBack() {
    if (activeTab) {
      navigate({ pathname: KITCHEN_BASE, search: withoutMode(location.search) });
    } else {
      navigate(isGuest ? "/" : "/dashboard");
    }
  }
  // =========================================================
  // INGREDIENT INPUT
  // =========================================================
  const [ingredientInput, setIngredientInput] = useState("");
  const [ingredients, setIngredients] = useState([]);
  // =========================================================
  // GENERATED INGREDIENT RECIPE
  // =========================================================
  const [ingredientRecipe, setIngredientRecipe] = useState(null);
  const [selectedDish, setSelectedDish] = useState("");
  const [generatingIngredientRecipe, setGeneratingIngredientRecipe] =
    useState(false);
  const [ingredientError, setIngredientError] = useState("");
  const ingredientController = useRef(null);
  useEffect(() => () => ingredientController.current?.abort(), []);

  // Stop an ingredient request when leaving its page. Keep the entered
  // ingredients and any completed recipe while switching between views.
  useEffect(() => {
    if (activeTab !== "ingredients" && ingredientController.current) {
      ingredientController.current.abort();
      ingredientController.current = null;
      setGeneratingIngredientRecipe(false);
    }
  }, [activeTab]);
  // =========================================================
  // QUICK INGREDIENTS
  // =========================================================
  const quickIngredients = [
    "Chicken",
    "Tomato",
    "Onion",
    "Garlic",
    "Egg",
    "Potato",
    "Rice",
    "Paneer",
    "Milk",
  ];
  // =========================================================
  // INGREDIENT SUMMARY
  // =========================================================
  const ingredientSummary = useMemo(
    () => ingredients.join(", "),
    [ingredients],
  );
  // =========================================================
  // SHOPPING LIST
  //
  // Preferred backend fields:
  // 1. shopping_list
  // 2. missing_ingredients
  // 3. required_ingredients_not_available
  //
  // Fallback:
  // optional_ingredients
  // =========================================================
  const groceryItems = useMemo(() => {
    if (!ingredientRecipe) {
      return [];
    }
    const fields = [
      ingredientRecipe.shopping_list,
      ingredientRecipe.missing_ingredients,
      ingredientRecipe.required_ingredients_not_available,
      ingredientRecipe.optional_ingredients,
    ];
    const rawItems = fields.find((item) => Array.isArray(item) || typeof item === "string") ?? [];
    const groceryArray = Array.isArray(rawItems) ? rawItems : asList(rawItems);
function cleanGroceryName(rawValue) {
      let value = String(rawValue || "").trim();
      value = value.replace(/^\d+(?:\.\d+|\/\d+)?\s*/i, "");
      value = value.replace(/^(?:tsp|teaspoons?|tbsp|tablespoons?|cups?|ml|millilit(?:er|re)s?|lit(?:er|re)s?|g|grams?|kg|kilograms?|oz|ounces?|cloves?|pieces?|pcs?|pinch(?:es)?|bunch(?:es)?|cans?|packs?)\b\.?\s*/i, "");
      value = value.replace(/\s*\([^)]*optional[^)]*\)\s*/gi, " ");
      value = value.replace(/\boptional\b/gi, "");
      value = value.replace(/,\s*(?:minced|chopped|sliced|diced|crushed|grated|peeled|ground|to taste|as needed).*$/i, "");
      value = value.replace(/\s+/g, " ").trim();
      return value ? value[0].toUpperCase() + value.slice(1) : "";
    }
    const cleanedItems = groceryArray
      .map((item) => {
        const rawName =
          typeof item === "string"
            ? item
            : item?.name || item?.ingredient || item?.item || "";
        return {
          name: cleanGroceryName(rawName),
          // Deliberately do NOT show recipe quantity
          // in the shopping list.
          quantity: "",
          category:
            typeof item === "object" ? String(item?.category || "").trim() : "",
        };
      })
      .filter((item) => item.name);
    // Remove duplicate grocery products.
    return cleanedItems.filter(
      (item, index, array) =>
        array.findIndex(
          (candidate) =>
            candidate.name.toLowerCase() === item.name.toLowerCase(),
        ) === index,
    );
  }, [ingredientRecipe]);
  // =========================================================
  // ADD INGREDIENT
  // =========================================================
  function addIngredient(rawIngredient = ingredientInput) {
    if (ingredientController.current) return;
    const parts = String(rawIngredient || "").split(",").map((item) => item.trim().replace(/\s+/g, " ")).filter(Boolean);
    if (!parts.length) return;
    if (parts.some((item) => item.length > 80)) {
      setIngredientError("Each ingredient must be 80 characters or fewer.");
      return;
    }
    const seen = new Set(ingredients.map((item) => item.toLowerCase()));
    const unique = parts.filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (ingredients.length + unique.length > 30) {
      setIngredientError("Please use 30 ingredients or fewer.");
      return;
    }
    setIngredientInput("");
    if (!unique.length) return;
    setIngredients((current) => [...current, ...unique]);
    setIngredientRecipe(null);
    setSelectedDish("");
    setIngredientError("");
  }
  // =========================================================
  // REMOVE INGREDIENT
  // =========================================================
  function removeIngredient(ingredient) {
    if (ingredientController.current) return;
    setIngredients((current) => current.filter((item) => item !== ingredient));
    setIngredientRecipe(null);
    setSelectedDish("");
    setIngredientError("");
  }
  // =========================================================
  // KEYBOARD INPUT
  // =========================================================
  function handleIngredientKeyDown(event) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addIngredient();
    }
  }
  // =========================================================
  // AI — GENERATE DIRECTLY FROM INGREDIENTS
  //
  // IMPORTANT:
  // This does NOT open AIRecipeSearch.
  // This does NOT ask "What would you like to cook?"
  //
  // Example:
  // Tomato + Onion + Garlic
  //          ↓
  // FoodKindl AI decides "Tomato Curry"
  //          ↓
  // Full recipe is returned.
  // =========================================================
  async function createRecipeBook() {
    if (ingredientController.current || authLoading) return;
    if (!ingredients.length) {
      setIngredientError("Please add at least one ingredient.");
      return;
    }
    const request = new AbortController();
    ingredientController.current = request;
    setGeneratingIngredientRecipe(true);
    setIngredientError("");
    setIngredientRecipe(null);
    setSelectedDish("");
    try {
      const response = await recipeClient(isGuest).post(
        "/ai/ingredient-recipe-book/",
        { ingredients: [...ingredients] },
        { timeout: 300000, signal: request.signal, ...(isGuest ? { headers: { Authorization: null } } : {}) }
      );
      if (request.signal.aborted) return;
      const raw = response.data?.recipe;
      if (!isRecipe(raw)) {
        setIngredientError("FoodKindl AI did not return a recipe. Please try again.");
        return;
      }
      const recipe = normalizeRecipe(raw);
      setSelectedDish(asText(response.data?.selected_dish) || recipe.title || "");
      setIngredientRecipe(recipe);
    } catch (error) {
      if (!request.signal.aborted && !axios.isCancel(error)) {
        setIngredientError(recipeError(error));
      }
    } finally {
      if (ingredientController.current === request) {
        ingredientController.current = null;
        if (!request.signal.aborted) setGeneratingIngredientRecipe(false);
      }
    }
  }
  return (
    <main className="ai-kitchen-page ai-kitchen-simple ak-editorial-v2 ak-editorial-v3">
      <div className="ai-simple-wrap">
        <header className="ai-simple-topbar">
          <button type="button" onClick={goBack} className="ai-simple-back">
            <ArrowLeft size={18} /> {activeTab ? "Choose another option" : isGuest ? "Back to FoodKindl" : "Dashboard"}
          </button>
          {!authLoading && isGuest && <span className="ai-simple-eyebrow">Guest access · No login required</span>}
        </header>
        {authLoading && <p role="status">Getting your kitchen ready...</p>}
        {!authLoading && !activeTab && (
          <section className="ai-simple-home" aria-label="Choose how to cook">
            <span className="ai-simple-eyebrow">MAKE SOMETHING GOOD</span>
            <h1>What would you like to cook?</h1>
            <p>{isGuest ? "Try basic recipe generation without signing up." : "Choose one way to start. You can switch at any time."}</p>
            <div className="ai-simple-choices">
              <button type="button" className="ai-simple-choice" onClick={() => openMode("ingredients")}>
                <span className="ai-simple-choice-icon"><Utensils size={27} /></span>
                <strong>Cook with what I have</strong>
                <span>Add ingredients from your kitchen and get a recipe you can make.</span>
                <b>Use my ingredients →</b>
              </button>
              <button type="button" className="ai-simple-choice" onClick={() => openMode("discover")}>
                <span className="ai-simple-choice-icon"><BookOpen size={27} /></span>
                <strong>Search any recipe</strong>
                <span>Enter a dish you want to make and get its recipe.</span>
                <b>Search for a dish →</b>
              </button>
            </div>
          </section>
        )}
        {!authLoading && activeTab === "ingredients" && (
          <section className="ai-simple-flow">
            <div className="ai-editorial-stage">
              <div className="ai-editorial-form">
                <div className="ai-simple-heading">
                  <span className="ai-simple-eyebrow">COOK WITH WHAT I HAVE</span>
                  <h1>What’s cooking today?</h1>
                  <p>Add ingredients you have. We’ll create a recipe for you.</p>
                </div>
          <div className="ai-ingredients-workspace">
            <div className="ai-ingredients-heading">
              <div className="ai-ingredients-heading-icon">
                <ChefHat size={20} />
              </div>
              <div>
                <span>WHAT'S IN YOUR KITCHEN?</span>
                <h2>Add your ingredients</h2>
                <p>
                  Tell FoodKindl what you have. You do not need to decide the
                  dish — the AI will do that.
                </p>
              </div>
            </div>
            {/* ===============================================
                  INGREDIENT INPUT
              ================================================ */}
            <div className="ai-ingredient-input-shell">
              <input
                type="text"
                value={ingredientInput}
                onChange={(event) => setIngredientInput(event.target.value)}
                onKeyDown={handleIngredientKeyDown}
                placeholder="e.g. tomato, onion, garlic..."
                aria-label="Ingredient name"
                maxLength={2400}
                disabled={generatingIngredientRecipe}
              />
              <button
                type="button"
                onClick={() => addIngredient()}
                disabled={!ingredientInput.trim() || generatingIngredientRecipe}
              >
                <Plus size={16} />
                Add
              </button>
            </div>
            <small className="ai-ingredient-input-help">
              Press Enter after each ingredient, or paste comma-separated ingredients.
            </small>
            {/* ===============================================
                  SELECTED INGREDIENTS
              ================================================ */}
            {ingredients.length > 0 && (
              <div className="ai-selected-ingredients">
                <div className="ai-selected-ingredients-title">
                  <span>YOUR INGREDIENTS</span>
                  <strong>{ingredients.length}</strong>
                </div>
                <div className="ai-ingredient-chip-list">
                  {ingredients.map((ingredient) => (
                    <span key={ingredient} className="ai-ingredient-chip">
                      {ingredient}
                      <button
                        type="button"
                        onClick={() => removeIngredient(ingredient)}
                        aria-label={`Remove ${ingredient}`}
                        disabled={generatingIngredientRecipe}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
            {/* ===============================================
                  QUICK ADD
              ================================================ */}
            <div className="ai-quick-ingredients">
              <span>QUICK ADD</span>
              <div>
                {quickIngredients.map((ingredient) => (
                  <button
                    key={ingredient}
                    type="button"
                    onClick={() => addIngredient(ingredient)}
                    disabled={generatingIngredientRecipe || ingredients.some(item => item.toLowerCase() === ingredient.toLowerCase())}
                  >
                    <Plus size={11} />
                    {ingredient}
                  </button>
                ))}
              </div>
            </div>
            {/* ===============================================
                  EXAMPLE
              ================================================ */}
            {ingredientError && (
              <div className="ai-ingredient-error" role="alert">{ingredientError}</div>
            )}
            {/* ===============================================
                  CREATE RECIPE BOOK
              ================================================ */}
            <button
              type="button"
              className="ai-create-recipe-book"
              onClick={createRecipeBook}
              disabled={ingredients.length === 0 || generatingIngredientRecipe || authLoading}
            >
              <span>
                {generatingIngredientRecipe ? (
                  <Sparkles size={19} />
                ) : (
                  <BookOpen size={19} />
                )}
              </span>
              <div>
                <strong>
                  {generatingIngredientRecipe
                    ? "FoodKindl AI is deciding what to cook..."
                    : "Find a recipe"}
                </strong>
                <small>
                  {generatingIngredientRecipe
                    ? "Finding the best dish from your ingredients"
                    : "No dish name needed — let AI choose for you"}
                </small>
              </div>
              <Sparkles size={17} />
            </button>
          </div>
              </div>
            </div>
            <div className="ai-editorial-results">
            {/* ===============================================
                  RESULT
              ================================================ */}
            {ingredientRecipe && (
              <article className="ai-generated-recipe-area ak-pantry-recipe">
                <header className="ak-pantry-recipe-header">
                  <div className="ai-generated-recipe-title">
                    <div>
                      <span>FOODKINDL AI SUGGESTS</span>
                      <h2>{selectedDish || ingredientRecipe.title || "Your recipe"}</h2>
                    </div>
                    <BookOpen size={26} aria-hidden="true" />
                  </div>
                  {ingredientRecipe.description && (
                    <p className="ai-recipe-description">{ingredientRecipe.description}</p>
                  )}
                  <div className="ak-pantry-context">
                    <div className="ai-recipe-prompt-preview">
                      <span>Based on your ingredients</span>
                      <strong>{ingredientSummary}</strong>
                    </div>
                    {ingredientRecipe.match_percentage !== undefined && (
                      <div className="ai-recipe-match">
                        <CheckCircle2 size={18} aria-hidden="true" />
                        <div>
                          <strong>{ingredientRecipe.match_percentage}% ingredient match</strong>
                          <small>AI estimate</small>
                        </div>
                      </div>
                    )}
                  </div>
                  {ingredientRecipe.reason && (
                    <div className="ai-recipe-reason">
                      <Sparkles size={18} aria-hidden="true" />
                      <p>{ingredientRecipe.reason}</p>
                    </div>
                  )}
                  {(ingredientRecipe.prep_time || ingredientRecipe.cook_time || ingredientRecipe.servings) && (
                    <div className="ai-recipe-meta-grid">
                      {ingredientRecipe.prep_time && (
                        <div className="ak-pantry-meta-item">
                          <Clock3 size={21} aria-hidden="true" />
                          <div><span>Preparation</span><strong>{ingredientRecipe.prep_time}</strong></div>
                        </div>
                      )}
                      {ingredientRecipe.cook_time && (
                        <div className="ak-pantry-meta-item">
                          <Clock3 size={21} aria-hidden="true" />
                          <div><span>Cooking</span><strong>{ingredientRecipe.cook_time}</strong></div>
                        </div>
                      )}
                      {ingredientRecipe.servings && (
                        <div className="ak-pantry-meta-item">
                          <Utensils size={21} aria-hidden="true" />
                          <div><span>Servings</span><strong>{ingredientRecipe.servings}</strong></div>
                        </div>
                      )}
                    </div>
                  )}
                </header>
                <div className="ak-pantry-body">
                  <aside className="ak-pantry-ingredients" aria-label="Recipe ingredients">
                    <h3 className="ak-pantry-column-heading">Ingredients</h3>
                    {ingredientRecipe.ingredients_used?.length > 0 && (
                      <section className="ak-pantry-ingredient-group">
                        <h4>From your kitchen</h4>
                        <ul className="ak-pantry-ingredient-list">
                          {ingredientRecipe.ingredients_used.map((ingredient, index) => (
                            <li key={index}>
                              <CheckCircle2 size={17} aria-hidden="true" />
                              <span>{ingredient}</span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                    {ingredientRecipe.optional_ingredients?.length > 0 && (
                      <section className="ak-pantry-ingredient-group">
                        <h4>Optional additions</h4>
                        <ul className="ak-pantry-ingredient-list is-optional">
                          {ingredientRecipe.optional_ingredients.map((ingredient, index) => (
                            <li key={index}>
                              <Plus size={16} aria-hidden="true" />
                              <span>{ingredient}</span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                    {ingredientRecipe.unused_ingredients?.length > 0 && (
                      <section className="ak-pantry-ingredient-group">
                        <h4>Keep aside for another dish</h4>
                        <ul className="ak-pantry-ingredient-list is-unused">
                          {ingredientRecipe.unused_ingredients.map((ingredient, index) => (
                            <li key={index}><span className="ak-pantry-muted-dot" aria-hidden="true" /><span>{ingredient}</span></li>
                          ))}
                        </ul>
                      </section>
                    )}
                    {!ingredientRecipe.ingredients_used?.length && !ingredientRecipe.optional_ingredients?.length && !ingredientRecipe.unused_ingredients?.length && (
                      <p className="ak-pantry-muted">The AI did not return ingredient details.</p>
                    )}
                  </aside>

                  <section className="ak-pantry-instructions" aria-label="Cooking instructions">
                    <div className="ak-pantry-instructions-heading">
                      <h3 className="ak-pantry-column-heading">How to make it</h3>
                      {ingredientRecipe.steps?.length > 0 && (
                        <span>{ingredientRecipe.steps.length} steps</span>
                      )}
                    </div>
                    {ingredientRecipe.steps?.length > 0 ? (
                      <ol className="ak-pantry-timeline">
                        {ingredientRecipe.steps.map((step, index) => {
                          const cleanStep = String(step || "")
                            .replace(/^\s*(?:step\s+)?(\d+)\s*[.)\-:]\s+/i, (prefix, number) => Number(number) === index + 1 ? "" : prefix)
                            .trim();
                          return (
                            <li className="ak-timeline-step" key={index}>
                              <span className="ak-timeline-number" aria-hidden="true">{index + 1}</span>
                              <div className="ak-timeline-copy"><p>{cleanStep}</p></div>
                            </li>
                          );
                        })}
                      </ol>
                    ) : <p className="ak-pantry-muted">No cooking steps were returned. Please try generating the recipe again.</p>}
                  </section>
                </div>

                {(ingredientRecipe.tips?.length > 0 || ingredientRecipe.serving_suggestion || ingredientRecipe.food_safety) && (
                  <div className="ak-pantry-notes">
                    {ingredientRecipe.tips?.length > 0 && (
                      <section className="ak-note-card">
                        <div className="ak-note-heading"><Lightbulb size={21} aria-hidden="true" /><h3>FoodKindl chef tips</h3></div>
                        <ul>
                          {ingredientRecipe.tips.map((tip, index) => <li key={index}>{tip}</li>)}
                        </ul>
                      </section>
                    )}
                    {ingredientRecipe.serving_suggestion && (
                      <section className="ak-note-card">
                        <div className="ak-note-heading"><Utensils size={21} aria-hidden="true" /><h3>Serving suggestion</h3></div>
                        <p>{ingredientRecipe.serving_suggestion}</p>
                      </section>
                    )}
                    {ingredientRecipe.food_safety && (
                      <section className="ak-note-card ak-safety-card">
                        <div className="ak-note-heading"><CheckCircle2 size={21} aria-hidden="true" /><h3>Food safety</h3></div>
                        <p>{ingredientRecipe.food_safety}</p>
                      </section>
                    )}
                  </div>
                )}

                <div className="ak-pantry-shopping">
                  {!isGuest ? (
                    <GroceryCompareOptions
                      recipeTitle={selectedDish || ingredientRecipe.title || ""}
                      groceryItems={groceryItems}
                    />
                  ) : (
                    <section className="ai-recipe-book-section">
                      <p>AI-generated recipes are suggestions. Check ingredients and cooking instructions before preparing food.</p>
                      <Link className="ai-simple-back" to="/login">Sign in for member recipe features</Link>
                    </section>
                  )}
                </div>
                {ingredientRecipe.steps?.length > 0 && (
                  <div className="ak-pantry-shopping">
                    {isGuest ? (
                      <Link className="ai-simple-back" to="/login">
                        Sign in to share your experience
                      </Link>
                    ) : (
                      <ShareExperience
                        feature="ai_kitchen"
                        eligible={true}
                        accessToken={localStorage.getItem("foodkindl_access")}
                      />
                    )}
                  </div>
                )}
              </article>
            )}
            </div>
          </section>
        )}
        {!authLoading && activeTab === "discover" && (
          <section className="ai-simple-flow">
            <div className="ai-editorial-stage">
              <div className="ai-editorial-form">
                <div className="ai-simple-heading">
                  <span className="ai-simple-eyebrow">SEARCH ANY RECIPE</span>
                  <h1>Have a dish in mind?</h1>
                  <p>Search for a dish and get ingredients and cooking steps.</p>
                </div>
                {isGuest ? <GuestDishSearch /> : <AIRecipeSearch />}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
