"use client";
import { t } from "@/shared/i18n";
import { useEffect, useRef, useState } from "react";
import {
  CheckCircleIcon,
  ProhibitIcon,
  TrashIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import ActionButton from "@/shared/components/ActionButton";
import { activeHousehold, useHouseholds } from "@/shared/hooks/use-session";
import { Sheet } from "@/shared/layout/Sheet";
import { useToast } from "@/shared/layout/Toast";
import { useHouseholdsPurge } from "../households/hooks/useHouseholdsPurge";
import {
  GATE_FINAL_WAIT,
  GATE_QUESTIONS,
  isCorrect,
  mathQuestions,
} from "../trash-gate-core";

/**
 * Deleting moves things to the trash so Undo works; this erases the trash for good. Only the
 * household owner sees it, matching the API. Emptying it is slow on purpose: read what happens,
 * answer five sums in a row, then wait a few seconds before the final button unlocks.
 */
export function TrashCard({ count }: { count: number }) {
  const { data: households } = useHouseholds();
  const house = activeHousehold(households);
  const [open, setOpen] = useState(false);
  if (!house || house.role !== "owner") return null;

  return (
    <div className="hv-card p-4">
      <p className="text-sm text-slate">
        {t(
          "Emptying the trash erases all {n} things above for good, for both of you.",
          { n: count },
        )}
      </p>
      <ActionButton
        variant="danger"
        icon={TrashIcon}
        onClick={() => setOpen(true)}
        className="mt-3 w-full"
      >
        {t("Empty trash")}
      </ActionButton>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Empty the trash?"
      >
        {/* Mounted only while open, so every attempt starts again from the first step. */}
        <EmptyTrashSteps householdId={house.id} onDone={() => setOpen(false)} />
      </Sheet>
    </div>
  );
}

type Step = "read" | "quiz" | "final";

function EmptyTrashSteps({
  householdId,
  onDone,
}: {
  householdId: string;
  onDone: () => void;
}) {
  const [step, setStep] = useState<Step>("read");
  return step === "read" ? (
    <ReadFirst onCancel={onDone} onNext={() => setStep("quiz")} />
  ) : step === "quiz" ? (
    <Quiz onPassed={() => setStep("final")} onCancel={onDone} />
  ) : (
    <FinalConfirm householdId={householdId} onDone={onDone} />
  );
}

/** Step 1: exactly what is erased and what is not. */
function ReadFirst({
  onCancel,
  onNext,
}: {
  onCancel: () => void;
  onNext: () => void;
}) {
  return (
    <div>
      <ul className="space-y-3 text-sm">
        <li className="flex gap-3">
          <TrashIcon className="mt-0.5 h-5 w-5 flex-none text-terra" />
          <span>
            <b className="block">{t("Erased for good")}</b>
            {t(
              "Everything deleted in this household that is still in the trash, for both of you.",
            )}
          </span>
        </li>
        <li className="flex gap-3">
          <ProhibitIcon className="mt-0.5 h-5 w-5 flex-none text-terra" />
          <span>
            <b className="block">{t("No way back")}</b>
            {t("Undo and restore stop working for those things.")}
          </span>
        </li>
        <li className="flex gap-3">
          <CheckCircleIcon className="mt-0.5 h-5 w-5 flex-none text-forest" />
          <span>
            <b className="block">{t("Not affected")}</b>
            {t(
              "The household, its members and everything you haven't deleted stay as they are.",
            )}
          </span>
        </li>
      </ul>
      <p className="mt-4 rounded-2xl bg-mist p-3 text-xs text-slate">
        {t(
          "To make sure this is on purpose, you'll answer {n} quick sums in a row. A wrong answer starts the sums again.",
          { n: GATE_QUESTIONS },
        )}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <ActionButton variant="soft" size="lg" onClick={onCancel}>
          {t("Keep the trash")}
        </ActionButton>
        <ActionButton variant="primary" size="lg" onClick={onNext}>
          {t("I understand")}
        </ActionButton>
      </div>
    </div>
  );
}

/** Step 2: five sums in a row; one wrong answer starts over with new sums. */
function Quiz({
  onPassed,
  onCancel,
}: {
  onPassed: () => void;
  onCancel: () => void;
}) {
  const [questions, setQuestions] = useState(() => mathQuestions());
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const q = questions[index];

  useEffect(() => input.current?.focus(), [index, questions]);

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typed.trim()) return;
    setTyped("");
    if (!isCorrect(q, typed)) {
      setWrong(true);
      setQuestions(mathQuestions());
      setIndex(0);
      return;
    }
    setWrong(false);
    if (index + 1 === questions.length) onPassed();
    else setIndex(index + 1);
  };

  return (
    <form onSubmit={check}>
      <div className="flex items-center justify-between text-xs font-bold text-slate">
        <span>
          {t("Question {n} of {total}", {
            n: index + 1,
            total: questions.length,
          })}
        </span>
        <span className="flex gap-1.5" aria-hidden="true">
          {questions.map((x, i) => (
            <i
              key={x.text}
              className={`h-2 w-2 rounded-full ${i < index ? "bg-forest" : i === index ? "bg-terra" : "bg-line"}`}
            />
          ))}
        </span>
      </div>
      <label className="mt-4 block text-center">
        <span className="block text-3xl font-black tabular-nums">
          {q.text} = ?
        </span>
        <input
          ref={input}
          value={typed}
          onChange={(e) => setTyped(e.target.value.replace(/[^\d-]/g, ""))}
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          aria-label={t("Answer to {sum}", { sum: q.text })}
          className="input mt-4 w-full rounded-2xl text-center text-xl font-bold"
        />
      </label>
      {wrong && (
        <p
          role="alert"
          className="mt-3 flex items-center gap-2 rounded-2xl bg-blush p-3 text-sm font-semibold text-terra"
        >
          <WarningIcon className="h-4 w-4 flex-none" />
          {t("Not quite. New sums, starting again from question 1.")}
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <ActionButton variant="soft" size="lg" onClick={onCancel}>
          {t("Cancel")}
        </ActionButton>
        <ActionButton
          type="submit"
          variant="primary"
          size="lg"
          disabled={!typed.trim()}
        >
          {t("Check")}
        </ActionButton>
      </div>
    </form>
  );
}

/** Step 3: the only button that erases anything, unlocked after a short wait. */
function FinalConfirm({
  householdId,
  onDone,
}: {
  householdId: string;
  onDone: () => void;
}) {
  const purge = useHouseholdsPurge();
  const toast = useToast();
  const [wait, setWait] = useState(GATE_FINAL_WAIT);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const erase = async () => {
    try {
      await purge(householdId);
      onDone();
    } catch {
      toast("Couldn't empty the trash. Try again");
    }
  };

  return (
    <div>
      <p className="flex items-center gap-2 text-sm font-bold text-forest">
        <CheckCircleIcon className="h-5 w-5" weight="fill" />
        {t("All {n} answered.", { n: GATE_QUESTIONS })}
      </p>
      <p className="mt-2 text-sm">
        {t(
          "Last chance: this erases everything in the trash for good, for both of you.",
        )}
      </p>
      <div className="mt-4 grid gap-2">
        <ActionButton
          variant="danger"
          size="lg"
          icon={TrashIcon}
          disabled={wait > 0}
          loading={purge.isPending}
          onClick={erase}
        >
          {wait > 0
            ? t("Erase for good ({n})", { n: wait })
            : t("Erase for good")}
        </ActionButton>
        <ActionButton variant="soft" size="lg" onClick={onDone}>
          {t("Keep the trash")}
        </ActionButton>
      </div>
    </div>
  );
}
