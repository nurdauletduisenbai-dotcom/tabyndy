"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { normalizePhone } from "../lib/phone";
import { useAnswer } from "../lib/stored-answers";
import { useToday } from "../lib/use-today";
import type { OrderRequest } from "./order-context";
import { describeOrder, newDraft, type OrderDraft, type Step, stepTitles } from "./order-draft";
import { sendOrder } from "./send-order";
import { Sheet } from "./sheet";
import { StepDelivery } from "./step-delivery";
import { type Receipt, StepDone } from "./step-done";
import { StepProduct } from "./step-product";
import { StepSummary, type SummaryErrors } from "./step-summary";

const EASE = [0.16, 1, 0.3, 1] as const;
const NO_ERRORS: SummaryErrors = { phone: false, consent: false, sending: false };

function StepProgress({ steps, current }: { steps: Step[]; current: Step }) {
  const position = steps.indexOf(current);
  return (
    <ol
      className={cn("mb-6 grid gap-2", steps.length === 2 ? "grid-cols-2" : "grid-cols-3")}
      aria-label="Шаги заявки"
    >
      {steps.map((step, index) => (
        <li key={step} className="grid gap-1.5" aria-current={step === current ? "step" : undefined}>
          <span className="h-[3px] overflow-hidden rounded-full bg-line">
            <span
              className={cn(
                "block h-full origin-left bg-ink transition-transform duration-500 ease-out",
                index <= position ? "scale-x-100" : "scale-x-0",
              )}
            />
          </span>
          <span className={cn("micro", step === current && "text-ink")}>
            {index + 1}. {stepTitles[step]}
          </span>
        </li>
      ))}
    </ol>
  );
}

interface OrderDialogProps {
  open: boolean;
  request: OrderRequest;
  onClose: () => void;
  /** Closing after the order was sent, so the next one starts empty. */
  onFinish: () => void;
}

export function OrderDialog({ open, request, onClose, onFinish }: OrderDialogProps) {
  const still = !!useReducedMotion();
  const today = useToday();
  const [name, setName] = useAnswer("name");
  const [by, setBy] = useAnswer("by");
  const [when, setWhen] = useAnswer("when");
  const [draft, setDraft] = useState(() => newDraft(request));
  const [step, setStep] = useState<Step>("product");
  const [errors, setErrors] = useState(NO_ERRORS);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const consentInput = useRef<HTMLInputElement>(null);

  const order = describeOrder(draft, { name, by, when }, today);
  const change = (patch: Partial<OrderDraft>) => {
    setDraft((was) => ({ ...was, ...patch }));
    const { variantId, customDetail } = { variantId: order.variant?.id, customDetail: draft.customDetail, ...patch };
    const optionsChanged = "variantId" in patch || "customDetail" in patch;
    if (order.isCertificate && optionsChanged && variantId && draft.product === request.product) {
      request.onCertificate?.(variantId, customDetail);
    }
  };
  const flag = (patch: Partial<SummaryErrors>) => setErrors((was) => ({ ...was, ...patch }));
  const go = (by: 1 | -1) => setStep(order.steps[order.steps.indexOf(step) + by]);
  const close = step === "done" ? onFinish : onClose;

  const submit = async () => {
    const phone = normalizePhone(draft.phone);
    if (!phone) {
      flag({ phone: true });
      phoneInput.current?.focus();
      return;
    }
    if (!draft.agreed) {
      flag({ consent: true });
      consentInput.current?.focus();
      consentInput.current?.scrollIntoView({ block: "center" });
      return;
    }
    setSending(true);
    flag({ sending: false });
    try {
      const accepted = await sendOrder(order, draft, phone);
      change({ phone });
      setReceipt(accepted);
      setStep("done");
    } catch {
      flag({ sending: true });
    } finally {
      setSending(false);
    }
  };

  let next = { label: "Дальше: ваш заказ", onClick: () => go(1) };
  if (step === "product") {
    next = {
      label: order.isCertificate ? `Дальше, ${order.price}` : "Дальше: когда и как получить",
      onClick: () => go(1),
    };
  } else if (step === "summary") {
    next = { label: sending ? "Отправляем" : "Отправить заявку", onClick: () => void submit() };
  }

  const footer =
    step === "done" ? (
      <button type="button" className="btn btn-2 btn-block" onClick={close}>
        Закрыть
      </button>
    ) : (
      <div className="flex gap-3">
        {step !== "product" && (
          <button type="button" className="btn btn-2 flex-none px-5" disabled={sending} onClick={() => go(-1)}>
            Назад
          </button>
        )}
        <button type="button" className="btn min-w-0 flex-1 px-4" disabled={sending} onClick={next.onClick}>
          {next.label}
        </button>
      </div>
    );

  return (
    <Sheet open={open} onClose={close} title={stepTitles[step]} page={step} footer={footer}>
      {step !== "done" && <StepProgress steps={order.steps} current={step} />}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className="grid grid-cols-[minmax(0,1fr)] gap-6"
          initial={still ? { opacity: 0 } : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={still ? { opacity: 0 } : { opacity: 0, x: -16 }}
          transition={{ duration: still ? 0.15 : 0.32, ease: EASE }}
        >
          {step === "product" && <StepProduct order={order} onChange={change} onName={setName} />}
          {step === "delivery" && (
            <StepDelivery
              order={order}
              draft={draft}
              onChange={change}
              onDue={setBy}
              onClearOccasion={() => setWhen("")}
              onClose={onClose}
            />
          )}
          {step === "summary" && (
            <StepSummary
              order={order}
              draft={draft}
              errors={errors}
              phoneInput={phoneInput}
              consentInput={consentInput}
              onChange={change}
              onPhoneError={(wrong) => flag({ phone: wrong })}
            />
          )}
          {step === "done" && receipt && <StepDone order={order} phone={draft.phone} receipt={receipt} />}
        </motion.div>
      </AnimatePresence>
    </Sheet>
  );
}
