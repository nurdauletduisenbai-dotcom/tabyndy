import { formatPrice, type Variant } from "../data/products";
import { capitalize } from "../lib/typography";

interface VariantChipsProps {
  label: string;
  variants: Variant[];
  selected?: string;
  /** Certificates for a sum: the price is the whole label. */
  priceOnly?: boolean;
  onSelect: (id: string) => void;
}

export function VariantChips({ label, variants, selected, priceOnly = false, onSelect }: VariantChipsProps) {
  return (
    <>
      <span className="micro">{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {variants.map(({ id, label: name, price }) => (
          <button
            key={id}
            type="button"
            className="chip chip-wrap"
            aria-pressed={id === selected}
            onClick={() => onSelect(id)}
          >
            {priceOnly ? (
              <span className="num whitespace-nowrap">{formatPrice({ price })}</span>
            ) : (
              capitalize(name)
            )}
            {!priceOnly && !name.includes("₸") && (
              <span className="num flex-none whitespace-nowrap opacity-60">{formatPrice({ price })}</span>
            )}
          </button>
        ))}
      </div>
    </>
  );
}
