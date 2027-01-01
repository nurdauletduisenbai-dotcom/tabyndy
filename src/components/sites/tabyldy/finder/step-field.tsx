import { type Step, stepNames } from "./steps";

interface StepFieldProps {
  step: Step;
  value: string;
  isOpen: boolean;
  onToggle: () => void;
  onClear: () => void;
}

/** One answer in the bar: opens its question, and a cross clears it. */
export function StepField({ step, value, isOpen, onToggle, onClear }: StepFieldProps) {
  const { title, empty } = stepNames[step];
  return (
    <div className="pod-field" data-open={isOpen || undefined} data-set={value ? "" : undefined}>
      <button
        type="button"
        id={`finder-${step}`}
        className="pod-open"
        aria-expanded={isOpen}
        aria-label={`${title}: ${value || empty}. ${isOpen ? "Свернуть" : "Изменить"}`}
        onClick={onToggle}
      >
        <span className="micro">{title}</span>
        <span className="pod-value">{value || empty}</span>
        <svg className="pod-chev" width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <path
            d="M2.5 5l4.5 4.5L11.5 5"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {value && (
        <button type="button" className="pod-x" aria-label={`Убрать: ${title.toLowerCase()}`} onClick={onClear}>
          <svg width="14" height="14" viewBox="0 0 18 18" aria-hidden>
            <path
              d="M3 3l12 12M15 3L3 15"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
