import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { DateField } from "../date-field";
import { formatDay, toIso } from "../lib/dates";
import { moveRadioWithArrows } from "../lib/radio-keys";
import { useAnswer } from "../lib/stored-answers";
import { useToday } from "../lib/use-today";
import { FileDrop } from "./file-drop";
import { deliveries, type Order, type OrderDraft } from "./order-draft";

const FINDER = "/podbor";

interface StepDeliveryProps {
  order: Order;
  draft: OrderDraft;
  onChange: (patch: Partial<OrderDraft>) => void;
  onDue: (iso: string) => void;
  onClearOccasion: () => void;
  onClose: () => void;
}

/** Leads to the gift finder with this day, keeping the answers given there. */
function InTimeLink({ due, onClose }: { due: Date; onClose: () => void }) {
  const router = useRouter();
  const onFinder = usePathname() === FINDER;
  const [who] = useAnswer("who");
  const day = toIso(due);

  const goThere = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const params = new URLSearchParams(onFinder ? window.location.search : who ? { who } : {});
    params.set("by", day);
    const address = `${FINDER}?${params.toString().replace(/%2C/g, ",")}`;
    if (!onFinder) return router.replace(address);
    window.history.replaceState(null, "", address);
    onClose();
  };

  return (
    <Link href={`${FINDER}?by=${day}`} className="link" onClick={goThere}>
      Что успеем к {formatDay(due)}
    </Link>
  );
}

interface DueHintProps {
  order: Order;
  byPost: boolean;
  onClose: () => void;
}

/** Under the date: when the order will be ready, or why the chosen day is too early. */
function DueHint({ order, byPost, onClose }: DueHintProps) {
  const { ready, arrives, due, tooLate, term } = order;
  if (tooLate && due && ready && arrives) {
    return (
      <span className="field-error">
        {byPost && ready <= due
          ? `Почтой не успеем: придёт к ${formatDay(arrives)}. Самовывоз или курьер по Астане успеют.`
          : `К этому дню не успеем, ближайший ${formatDay(arrives)}. Можно написать нам, подумаем вместе.`}{" "}
        <InTimeLink due={due} onClose={onClose} />
      </span>
    );
  }
  let hint = `${(term ?? "срок скажем в чате").replace(/^./, (letter) => letter.toUpperCase())}.`;
  if (ready && arrives) {
    hint = byPost
      ? `Готово к ${formatDay(ready)}, почтой придёт к ${formatDay(arrives)}.`
      : `Готово к ${formatDay(ready)}. Превью и доставка по Астане уже внутри.`;
  }
  return <span className="field-hint">{hint}</span>;
}

export function StepDelivery({
  order,
  draft,
  onChange,
  onDue,
  onClearOccasion,
  onClose,
}: StepDeliveryProps) {
  const today = useToday();
  const byPost = draft.delivery === "post";
  return (
    <>
      <div className="field">
        <label htmlFor="order-due">К какому дню нужно? Можно не указывать</label>
        <DateField
          id="order-due"
          value={order.due ? toIso(order.due) : ""}
          min={today ? toIso(today) : undefined}
          onChange={onDue}
        />
        <DueHint order={order} byPost={byPost} onClose={onClose} />
      </div>

      {order.occasion && (
        <p className="flex flex-wrap items-baseline gap-x-3 text-[0.9375rem]">
          <span>Повод: {order.occasion}</span>
          <button type="button" className="link small" onClick={onClearOccasion}>
            Убрать
          </button>
        </p>
      )}

      <fieldset className="grid gap-2">
        <legend className="micro mb-2">Как получить</legend>
        <div className="chips" role="radiogroup" onKeyDown={moveRadioWithArrows}>
          {deliveries.map(({ id, label }) => {
            const selected = id === draft.delivery;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                className="chip"
                onClick={() => onChange({ delivery: id })}
              >
                {label}
              </button>
            );
          })}
        </div>
        {draft.delivery !== "pickup" && <span className="micro">Точную цену скажем после адреса.</span>}
        {byPost && (
          <div className="field mt-2">
            <label htmlFor="order-city">Город</label>
            <input
              id="order-city"
              value={draft.city}
              maxLength={40}
              placeholder="Алматы"
              onChange={(event) => onChange({ city: event.target.value })}
            />
          </div>
        )}
      </fieldset>

      {!order.isCertificate && (
        <div className="grid gap-2">
          <span className="micro">{["Файлы, если есть", order.fileHint].filter(Boolean).join(": ")}</span>
          <FileDrop
            files={draft.files}
            accept={
              order.product.inputs.includes("gpx")
                ? ".gpx,.tcx,.fit,image/*,.pdf,.svg,.ai"
                : "image/*,.pdf,.svg,.ai"
            }
            onChange={(files) => onChange({ files })}
          />
        </div>
      )}
    </>
  );
}
