import { telegramWith, whatsappWith } from "./lib/links";

interface WaitingListProps {
  /** What to be told about, as the message goes on: "на лампы". */
  subject: string;
  /** One kit "выйдет", several "выйдут". */
  released: "выйдет" | "выйдут";
  id?: string;
}

/** For things that are not on sale yet: a ready message for the chat. */
export function WaitingList({ subject, released, id }: WaitingListProps) {
  const message = `Здравствуйте! Запишите меня в лист ожидания${subject}. Сообщите, когда ${released}.`;
  return (
    <div id={id} className="grid scroll-mt-4 content-start gap-5">
      <p className="m-0 max-w-[48ch] text-ink-2">
        Цены и даты выхода пока нет. Напишите нам, и сообщим первыми, когда {released}. Текст сообщения уже
        готов.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <a className="btn" href={whatsappWith(message)} target="_blank" rel="noreferrer">
          Сообщить, когда {released}
        </a>
        <a className="btn btn-2" href={telegramWith(message)} target="_blank" rel="noreferrer">
          В Telegram
        </a>
      </div>
      <p className="micro m-0">Откроется WhatsApp. Список ведём в чате, на сайте ничего не храним.</p>
    </div>
  );
}

export function WaitingListSection(props: Omit<WaitingListProps, "id">) {
  return (
    <section id="waitlist" className="section scroll-mt-4 bg-plaster" aria-labelledby="wait-h">
      <div className="wrap grid gap-8 md:grid-cols-[5fr_7fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <h2 id="wait-h" className="t-2 m-0">
          Сообщим, когда выйдут.
        </h2>
        <WaitingList {...props} />
      </div>
    </section>
  );
}
