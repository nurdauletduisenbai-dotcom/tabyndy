import type { ReactNode } from "react";
import { faqData } from "./data/structured-data";
import { JsonLd } from "./json-ld";

interface FaqItem<Answer> {
  question: string;
  answer: Answer;
}

function Questions({ items }: { items: FaqItem<ReactNode>[] }) {
  return (
    <div className="beg-acc">
      {items.map(({ question, answer }, index) => (
        <details key={question} open={index === 0}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}

type FaqProps =
  | { items: FaqItem<ReactNode>[]; forSearch?: false }
  /** Also tells search engines about the questions. */
  | { items: FaqItem<string>[]; forSearch: true };

/** Questions that open one by one; the first is open from the start. */
export function Faq(props: FaqProps) {
  return (
    <>
      {props.forSearch && <JsonLd data={faqData(props.items)} />}
      <Questions items={props.items} />
    </>
  );
}
