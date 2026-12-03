"use client";
import { dateLocale, t } from "@/shared/i18n";
import { useState } from "react";
import {
  BasketIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ClockIcon,
  HeartIcon,
  MagicWandIcon,
  MapPinIcon,
  PencilSimpleIcon,
  ShoppingCartIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useEditor } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";
import { Sheet } from "@/shared/layout/Sheet";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { FormSheet } from "@/shared/ui/form";
import {
  AddBar,
  Check,
  Chip,
  IconTile,
  QueryView,
  Section,
  Stars,
  btn,
  tone,
} from "@/shared/ui/kit";
import { formatDay, formatMoney, relativeDays } from "@/shared/utils/format";
import {
  DIFFICULTY,
  KINDS,
  PANTRY_CATEGORIES,
  ingredientsText,
  logFields,
  numberify,
  pantryFields,
  parseIngredients,
  placeFields,
  recipeFields,
  useFoodCrud,
  useLogs,
  useMealPlan,
  usePantry,
  usePlaces,
  useRecipe,
  useRecipes,
  useSuggestions,
  visitFields,
  type FoodLog,
  type PantryItem,
  type Place,
  type Recipe,
} from "../api";

export function FoodScreen() {
  const [tab] = useSubTab("/food");
  return (
    <div className="fade-in">
      <SubTabs section="/food" />
      {tab === "log" && <FoodLogTab />}
      {tab === "visit" && <PlacesTab />}
      {tab === "recipes" && <RecipesTab />}
      {tab === "plan" && <MealPlanTab />}
      {tab === "pantry" && <PantryTab />}
    </div>
  );
}

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};

/* ---------- Food log ---------- */

function FoodLogTab() {
  const { today } = useToday();
  const [size, setSize] = useState(20);
  const logs = useLogs(size);
  const crud = useFoodCrud("/food/logs");
  const ed = useEditor<FoodLog>();
  const kindLabel = (k: string) => KINDS.find(([v]) => v === k)?.[1] ?? k;
  const submit = (v: Record<string, unknown>) => {
    const body = numberify(v, ["ratingHis", "ratingHer"]);
    return ed.item ? crud.update(ed.item.id)(body) : crud.create(body);
  };
  return (
    <>
      <AddBar label="Log a meal" onClick={() => ed.create()} />
      <QueryView
        query={logs}
        isEmpty={(d) => !d.items.length}
        empty="The food log is empty. Log what you eat and rate it."
      >
        {(d) => (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {d.items.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => ed.edit(l)}
                  className="tap hv-card flex flex-col p-2.5 text-left"
                >
                  {l.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- uploaded photo or an external URL
                    <img
                      src={l.photoUrl}
                      alt=""
                      loading="lazy"
                      className="h-28 w-full rounded-2xl object-cover"
                    />
                  ) : (
                    <span
                      className="grid h-28 place-items-center rounded-2xl"
                      style={{ background: "var(--color-butter)" }}
                    >
                      <IconTile
                        slug={
                          l.kind === "drink"
                            ? "coffee"
                            : l.kind === "dessert"
                              ? "cake"
                              : "fork-knife"
                        }
                        bg="transparent"
                        fg="var(--color-gold-ink)"
                        size="lg"
                      />
                    </span>
                  )}
                  <b className="mt-2.5 line-clamp-2 block text-sm leading-tight">
                    {l.isFavorite && (
                      <HeartIcon
                        className="mr-1 inline h-3.5 w-3.5 text-terra"
                        weight="fill"
                      />
                    )}
                    {l.dishName}
                  </b>
                  {l.placeName && (
                    <span className="block truncate text-[11px] text-slate">
                      {l.placeName}
                    </span>
                  )}
                  <span className="mt-1.5 flex items-center justify-between">
                    <Stars value={Math.round(l.averageRating ?? 0)} />
                    <span className="text-[11px] font-bold text-slate">
                      {l.price ? formatMoney(l.price) : formatDay(l.eatenOn)}
                    </span>
                  </span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    <Chip className={tone.outline}>{t(kindLabel(l.kind))}</Chip>
                    {l.tags.slice(0, 2).map((tg) => (
                      <Chip key={tg}>{tg}</Chip>
                    ))}
                  </span>
                </button>
              ))}
            </div>
            {d.meta.total > d.items.length && size < 100 && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setSize(Math.min(100, size + 20))}
                  className={btn.ghost}
                >
                  {t("Load more")}
                </button>
              </div>
            )}
          </>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit meal" : "Log a meal"}
        fields={logFields}
        initial={ed.item ?? { eatenOn: today, kind: "meal", isFavorite: false }}
        onSubmit={submit}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Places ---------- */

function PlacesTab() {
  const { today } = useToday();
  const places = usePlaces();
  const crud = useFoodCrud("/food/places");
  const ed = useEditor<Place>();
  const visit = useEditor<Place>();
  const [showVisited, setShowVisited] = useState(false);
  return (
    <>
      <AddBar label="Add a place to try" onClick={() => ed.create()} />
      <QueryView
        query={places}
        empty="No places yet. Save places you want to try."
      >
        {(rows) => {
          const want = rows.filter((p) => p.status === "want_to_visit");
          const been = rows.filter((p) => p.status === "visited");
          return (
            <>
              {want.length ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {want.map((p) => (
                    <div key={p.id} className="hv-card p-4">
                      <button
                        type="button"
                        onClick={() => ed.edit(p)}
                        className="tap block w-full text-left"
                      >
                        <span className="flex justify-between gap-2">
                          <b className="text-sm">{p.name}</b>
                          {p.cuisine && <Chip>{p.cuisine}</Chip>}
                        </span>
                        {p.area && (
                          <span className="mt-1 flex items-center gap-1 text-xs text-slate">
                            <MapPinIcon className="h-3 w-3" /> {p.area}
                          </span>
                        )}
                        {p.mustTry && (
                          <span className="mt-2 block text-xs">
                            <b>{t("Must try")}:</b> {p.mustTry}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => visit.edit(p)}
                        className={`${btn.primary} mt-3 w-full`}
                      >
                        {t("Been here & rate it")}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-slate">
                  {t("All visited. Add a new place with the button above.")}
                </p>
              )}
              {been.length > 0 && (
                <>
                  <Section
                    title={t("Visited ({n})", { n: been.length })}
                    action={
                      <button
                        type="button"
                        onClick={() => setShowVisited(!showVisited)}
                        className="text-xs font-bold text-forest"
                      >
                        {showVisited ? t("Hide") : t("Show")}
                      </button>
                    }
                  />
                  {showVisited && (
                    <div className="hv-card divide-y divide-line">
                      {been.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => ed.edit(p)}
                          className="tap flex w-full items-center gap-3 p-3.5 text-left"
                        >
                          <span className="min-w-0 flex-1">
                            <b className="block truncate text-sm">{p.name}</b>
                            <span className="text-xs text-slate">
                              {[
                                p.cuisine,
                                p.area,
                                p.visitedAt &&
                                  formatDay(p.visitedAt.slice(0, 10)),
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </span>
                          {p.isFavorite && (
                            <HeartIcon
                              className="h-4 w-4 text-terra"
                              weight="fill"
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          );
        }}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit place" : "New place to try"}
        fields={placeFields}
        initial={ed.item ?? { isFavorite: false }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
      <FormSheet
        open={visit.open}
        onClose={visit.close}
        title={t("Visit: {name}", { name: visit.item?.name ?? "" })}
        fields={visitFields}
        initial={{ isFavorite: visit.item?.isFavorite ?? false }}
        submitLabel="Save to the Food Log"
        onSubmit={(v) =>
          crud.action(
            "POST",
            `/${visit.item!.id}/visit`,
            { ...numberify(v, ["ratingHis", "ratingHer"]), eatenOn: today },
            "Added to the Food Log",
          )
        }
      />
    </>
  );
}

/* ---------- Recipes ---------- */

function RecipesTab() {
  const { today } = useToday();
  const recipes = useRecipes();
  const crud = useFoodCrud("/food/recipes");
  const ed = useEditor<Recipe>();
  const [openId, setOpenId] = useState<string>();
  const editing = useRecipe(ed.open ? ed.item?.id : undefined);

  const submit = (v: Record<string, unknown>) => {
    const { ingredientsText: text, ...rest } = v;
    const body = {
      ...rest,
      prepMinutes: rest.prepMinutes === null ? null : Number(rest.prepMinutes),
      ingredients: parseIngredients(text),
    };
    return ed.item ? crud.update(ed.item.id)(body) : crud.create(body);
  };

  return (
    <>
      <AddBar label="Add a recipe" onClick={() => ed.create()} />
      <QueryView
        query={recipes}
        isEmpty={(d) => !d.items.length}
        empty="No recipes yet. Save your go-to home recipes."
      >
        {(d) => (
          <div className="grid gap-3 md:grid-cols-2">
            {d.items.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setOpenId(r.id)}
                className="tap hv-card p-4 text-left"
              >
                <span className="flex items-start justify-between gap-2">
                  <b>{r.name}</b>
                  <Chip className={DIFFICULTY[r.difficulty][1]}>
                    {t(DIFFICULTY[r.difficulty][0])}
                  </Chip>
                </span>
                <span className="mt-1 flex items-center gap-3 text-xs text-slate">
                  {r.prepMinutes !== null && (
                    <span className="flex items-center gap-1">
                      <ClockIcon className="h-3 w-3" />{" "}
                      {t("{n} min", { n: r.prepMinutes })}
                    </span>
                  )}
                  <span>{t("{n} ingredients", { n: r.ingredientCount })}</span>
                </span>
                {r.missingCount !== undefined && r.ingredientCount > 0 && (
                  <Chip
                    className={`mt-3 ${r.missingCount ? tone.warn : tone.ok}`}
                  >
                    {r.missingCount
                      ? t("{n} ingredients missing", { n: r.missingCount })
                      : t("All ingredients in the pantry")}
                  </Chip>
                )}
              </button>
            ))}
          </div>
        )}
      </QueryView>
      <RecipeSheet
        id={openId}
        onClose={() => setOpenId(undefined)}
        onEdit={(r) => {
          setOpenId(undefined);
          ed.edit(r);
        }}
        today={today}
      />
      {(!ed.item || editing.data) && (
        <FormSheet
          open={ed.open}
          onClose={ed.close}
          title={ed.item ? "Edit recipe" : "New recipe"}
          fields={recipeFields}
          initial={
            editing.data
              ? {
                  ...editing.data,
                  ingredientsText: ingredientsText(editing.data.ingredients),
                }
              : { difficulty: "easy" }
          }
          onSubmit={submit}
          onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
        />
      )}
    </>
  );
}

function RecipeSheet({
  id,
  onClose,
  onEdit,
  today,
}: {
  id?: string;
  onClose: () => void;
  onEdit: (r: Recipe) => void;
  today: string;
}) {
  const recipe = useRecipe(id);
  const crud = useFoodCrud("/food/recipes");
  const r = recipe.data;
  return (
    <Sheet open={!!id} onClose={onClose} title={r?.name ?? t("Recipe")}>
      {!r ? (
        <p className="py-6 text-center text-sm text-slate">{t("Loading…")}</p>
      ) : (
        <>
          {r.photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded photo, any size
            <img
              src={r.photoUrl}
              alt=""
              className="mb-3 aspect-video w-full rounded-2xl object-cover"
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Chip className={DIFFICULTY[r.difficulty][1]}>
              {t(DIFFICULTY[r.difficulty][0])}
            </Chip>
            {r.prepMinutes !== null && (
              <Chip className={tone.outline}>{r.prepMinutes} menit</Chip>
            )}
            <button
              type="button"
              onClick={() => onEdit(r)}
              className="tap ml-auto inline-flex items-center gap-1 text-xs font-bold text-forest"
            >
              <PencilSimpleIcon className="h-3.5 w-3.5" /> {t("Edit")}
            </button>
          </div>
          <p className="mb-2 mt-4 text-xs font-bold text-slate">
            {t("Ingredients")}
          </p>
          <div className="space-y-2">
            {r.ingredients.map((g) => (
              <div key={g.id} className="flex items-center gap-2.5 text-sm">
                <Check on={!!g.inPantry} />
                <span className={g.inPantry ? "text-slate" : ""}>
                  {g.name}
                  {g.quantity && (
                    <span className="text-slate"> · {g.quantity}</span>
                  )}
                  {g.inPantry && (
                    <small className="font-bold text-forest"> (pantry)</small>
                  )}
                </span>
              </div>
            ))}
            {!r.ingredients.length && (
              <p className="text-sm text-slate">{t("No ingredients yet.")}</p>
            )}
          </div>
          {r.instructions && (
            <>
              <p className="mb-2 mt-4 text-xs font-bold text-slate">
                {t("Method")}
              </p>
              <p className="whitespace-pre-line text-sm leading-relaxed">
                {r.instructions}
              </p>
            </>
          )}
          <button
            type="button"
            disabled={!r.missingCount}
            onClick={() =>
              crud
                .action(
                  "POST",
                  `/${r.id}/send-to-buy-list?today=${today}`,
                  undefined,
                  "Ingredients added to the Buy List",
                )
                .then(onClose)
            }
            className={`${r.missingCount ? btn.soft : btn.ghost} mt-5 w-full py-3`}
          >
            <ShoppingCartIcon className="h-4 w-4" />
            {r.missingCount
              ? t("Send {n} missing ingredients to the Buy List", {
                  n: r.missingCount,
                })
              : t("All ingredients available")}
          </button>
        </>
      )}
    </Sheet>
  );
}

/* ---------- Meal plan ---------- */

const WEEKDAY = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString(dateLocale(), {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

function MealPlanTab() {
  const { today } = useToday();
  const [week, setWeek] = useState(0);
  const from = addDays(today, week * 7);
  const to = addDays(from, 6);
  const plan = useMealPlan(from, to);
  const suggestions = useSuggestions();
  const recipes = useRecipes();
  const crud = useFoodCrud("/food/meal-plan");
  const [picking, setPicking] = useState<string | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));

  const set = (day: string, recipeId: string) =>
    crud
      .action(
        "PUT",
        "",
        { plannedOn: day, slot: "dinner", recipeId },
        "Dish saved",
      )
      .then(() => setPicking(null));
  const clear = (day: string) =>
    crud.action(
      "DELETE",
      `?plannedOn=${day}&slot=dinner`,
      undefined,
      "Dish removed",
    );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setWeek(week - 1)}
            className="tap grid h-9 w-9 place-items-center rounded-full border border-line bg-surf"
            aria-label={t("Previous week")}
          >
            <CaretLeftIcon className="h-4 w-4" />
          </button>
          <b className="text-sm">
            {week === 0
              ? t("Next 7 days")
              : `${formatDay(from)} – ${formatDay(to)}`}
          </b>
          <button
            type="button"
            onClick={() => setWeek(week + 1)}
            className="tap grid h-9 w-9 place-items-center rounded-full border border-line bg-surf"
            aria-label={t("Next week")}
          >
            <CaretRightIcon className="h-4 w-4" />
          </button>
        </div>
        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={() =>
              crud.action(
                "POST",
                "/autofill",
                { from, to, today, slot: "dinner" },
                "This week's menu is filled",
              )
            }
            className={`${btn.soft} flex-1`}
          >
            <MagicWandIcon className="h-4 w-4" /> {t("Autofill")}
          </button>
          <button
            type="button"
            disabled={!plan.data?.missingIngredients.length}
            onClick={() =>
              crud.action(
                "POST",
                "/send-to-buy-list",
                { from, to, today },
                "Ingredients added to the Buy List",
              )
            }
            className={`${btn.ghost} flex-1`}
          >
            <BasketIcon className="h-4 w-4" /> {t("To the Buy List")}
          </button>
        </div>
        <QueryView query={plan} rows={4}>
          {(d) => (
            <div className="hv-card divide-y divide-line">
              {days.map((day) => {
                const meal = d.meals.find(
                  (m) => m.plannedOn === day && m.slot === "dinner",
                );
                return (
                  <div key={day} className="flex items-center gap-3 p-3.5">
                    <span
                      className={`w-20 flex-none text-xs font-bold ${day === today ? "text-forest" : "text-slate"}`}
                    >
                      {day === today ? t("Today") : WEEKDAY(day)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPicking(day)}
                      className="tap min-w-0 flex-1 text-left"
                    >
                      {meal ? (
                        <>
                          <b className="block truncate text-sm">
                            {meal.recipe?.name ?? meal.note}
                          </b>
                          {meal.missing.length > 0 && (
                            <span className="block truncate text-[11px] text-gold-ink">
                              {t("Missing")}: {meal.missing.join(", ")}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-sm font-semibold text-forest">
                          + {t("Choose a dish")}
                        </span>
                      )}
                    </button>
                    {meal && (
                      <button
                        type="button"
                        onClick={() => clear(day)}
                        aria-label={t("Remove dish")}
                        className="tap grid h-8 w-8 place-items-center rounded-full text-slate"
                      >
                        <XIcon className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </QueryView>
        {!!plan.data?.missingIngredients.length && (
          <p className="mt-2 text-xs text-slate">
            Perlu dibeli:{" "}
            <b className="text-ink">
              {plan.data.missingIngredients.join(", ")}
            </b>
          </p>
        )}
      </div>
      <div>
        <Section title="Use what's about to run out" className="lg:mt-0" />
        <QueryView
          query={suggestions}
          empty="Add recipes and fill the pantry to get suggestions."
        >
          {(rows) => (
            <div className="space-y-2">
              {rows.map((s) => (
                <div
                  key={s.id}
                  className="hv-card flex items-center gap-3 p-3.5"
                >
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-sm">{s.name}</b>
                    <span className="block truncate text-xs text-slate">
                      {s.useSoon.length
                        ? `${t("Uses")}: ${s.useSoon.join(", ")}`
                        : s.missingCount
                          ? t("{n} ingredients missing", { n: s.missingCount })
                          : t("All ingredients available")}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => set(today, s.id)}
                    className="tap rounded-full bg-forest px-3 py-2 text-xs font-bold text-white"
                  >
                    {t("Cook today")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </QueryView>
      </div>
      <Sheet
        open={picking !== null}
        onClose={() => setPicking(null)}
        title={picking ? t("Menu for {day}", { day: WEEKDAY(picking) }) : ""}
      >
        {recipes.data?.items.length ? (
          <div className="hv-card divide-y divide-line">
            {recipes.data.items.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => picking && set(picking, r.id)}
                className="tap flex w-full items-center gap-3 p-3.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{r.name}</b>
                  <span className="text-xs text-slate">
                    {r.prepMinutes !== null
                      ? `${t("{n} min", { n: r.prepMinutes })} · `
                      : ""}
                    {r.missingCount
                      ? t("{n} missing", { n: r.missingCount })
                      : t("all ingredients")}
                  </span>
                </span>
                <Chip className={DIFFICULTY[r.difficulty][1]}>
                  {t(DIFFICULTY[r.difficulty][0])}
                </Chip>
              </button>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-slate">
            {t("No recipes yet. Add some in the Recipes tab first.")}
          </p>
        )}
      </Sheet>
    </div>
  );
}

/* ---------- Pantry ---------- */

const PANTRY_TONE: Record<PantryItem["status"], string> = {
  expired: tone.bad,
  use_soon: tone.warn,
  ok: tone.ok,
  no_date: tone.muted,
};

function PantryTab() {
  const pantry = usePantry();
  const crud = useFoodCrud("/food/pantry");
  const ed = useEditor<PantryItem>();
  const status = (p: PantryItem) =>
    p.status === "expired"
      ? t("Expired")
      : p.status === "no_date"
        ? t("No date")
        : relativeDays(p.daysLeft);
  return (
    <>
      <AddBar label="Add an item" onClick={() => ed.create()} />
      <QueryView
        query={pantry}
        isEmpty={(d) => !d.items.length}
        empty="The pantry is empty. Log what's in the fridge and cupboards."
      >
        {(d) => (
          <>
            {(d.summary.useSoon > 0 || d.summary.expired > 0) && (
              <div className="hv-card mb-3 p-4 text-sm">
                {d.summary.useSoon > 0 && (
                  <p>
                    <b className="text-gold-ink">
                      {t("{n} items", { n: d.summary.useSoon })}
                    </b>{" "}
                    {t(
                      d.summary.useSoon === 1
                        ? "needs using soon."
                        : "need using soon.",
                    )}
                  </p>
                )}
                {d.summary.expired > 0 && (
                  <p>
                    <b className="text-terra">
                      {t("{n} items", { n: d.summary.expired })}
                    </b>{" "}
                    {t(
                      d.summary.expired === 1
                        ? "has expired."
                        : "have expired.",
                    )}
                  </p>
                )}
              </div>
            )}
            <div className="md:grid md:grid-cols-2 md:gap-x-4">
              {PANTRY_CATEGORIES.map(([cat, label, icon]) => {
                const list = d.items.filter((p) => p.category === cat);
                if (!list.length) return null;
                return (
                  <div key={cat}>
                    <Section title={label} />
                    <div className="hv-card divide-y divide-line">
                      {list.map((p) => (
                        <div key={p.id} className="flex items-center gap-3 p-3">
                          <button
                            type="button"
                            onClick={() => ed.edit(p)}
                            className="tap flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <IconTile slug={icon} size="sm" />
                            <span className="min-w-0 flex-1">
                              <b className="block truncate text-sm">{p.name}</b>
                              <span className="text-xs text-slate">
                                {p.quantity ?? ""}
                              </span>
                            </span>
                            <Chip className={PANTRY_TONE[p.status]}>
                              {status(p)}
                            </Chip>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              crud.action(
                                "POST",
                                `/${p.id}/used-up`,
                                { addToBuyList: true },
                                t("{name} used up, added to the Buy List", {
                                  name: p.name,
                                }),
                              )
                            }
                            className="tap rounded-full border border-line px-2.5 py-1.5 text-[11px] font-bold text-slate"
                          >
                            {t("Used up")}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit item" : "Add an item"}
        fields={pantryFields}
        initial={ed.item ?? { category: "produce" }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}
