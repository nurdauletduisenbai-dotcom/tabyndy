import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { soonPageData } from "../data/structured-data";
import { Faq } from "../faq";
import { JsonLd } from "../json-ld";
import { SoonBadge } from "../soon-badge";
import { WaitingListSection } from "../waiting-list";

function Intro() {
  return (
    <section className="wrap grid gap-5 pb-12 pt-10 md:pb-20 md:pt-16">
      <SoonBadge />
      <h1 className="t-hero m-0 max-w-[14ch]">
        Глина и <span className="accent">свет.</span>
      </h1>
      <p className="lead m-0 max-w-[46ch]">
        Лампы вместе с гончарной мастерской по соседству. Керамика ручной работы и 3D-печать. Делаем в Алматы.
      </p>
      <p className="small m-0 max-w-[60ch]">
        Ламп ещё нет, фото покажем, когда сделаем первые. Цены и даты пока нет.{" "}
        <a href="#waitlist" className="link">
          Записаться в лист ожидания
        </a>
      </p>
    </section>
  );
}

const features = [
  { title: "Руками", text: "Керамику делает мастер, каждую вручную. Двух одинаковых не будет." },
  { title: "Печатью", text: "Свою часть печатаем сами, в нашей мастерской." },
  { title: "Немного", text: "Небольшие партии. Кто записался, узнает первым." },
];

function Features() {
  return (
    <section className="border-t border-line" aria-label="Какими будут лампы">
      <div className="wrap">
        <ul className="m-0 grid list-none p-0 md:grid-cols-3">
          {features.map(({ title, text }) => (
            <li
              key={title}
              className="grid content-start gap-2 border-b border-line py-8 md:border-b-0 md:border-r md:px-8 md:first:pl-0 md:last:border-r-0"
            >
              <h2 className="t-3 m-0">{title}</h2>
              <p className="m-0 text-ink-2">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function OwnLamp() {
  return (
    <section className="section" aria-labelledby="own-h">
      <div className="wrap grid gap-4 md:grid-cols-[5fr_7fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <h2 id="own-h" className="t-2 m-0">
          Нужна своя?
        </h2>
        <div className="grid content-start gap-4">
          <p className="m-0 max-w-[48ch] text-ink-2">
            Под интерьер, кафе или офис. Опишите идею, бесплатно покажем грубый макет и цену.
          </p>
          <Link href="/na-zakaz?idea=lampa#brief" className="link w-fit">
            Описать идею
          </Link>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="section border-t border-line" aria-labelledby="faq-h">
      <div className="wrap grid gap-8 md:grid-cols-[4fr_8fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <h2 id="faq-h" className="t-2 m-0">
          Вопросы
        </h2>
        <Faq
          forSearch
          items={[
            {
              question: "Когда выйдут?",
              answer: "Даты пока нет. Сейчас выбираем дизайн. Запишитесь, и напишем первыми.",
            },
            {
              question: "Сколько стоят?",
              answer: "Цену назовём перед выходом. Сейчас её нет, придумывать не будем.",
            },
            {
              question: "Почему нет фото?",
              answer: "Ламп ещё нет. Покажем настоящие фото, когда сделаем первые.",
            },
            {
              question: "Можно лампу под свой интерьер?",
              answer:
                "Напишите, что хотите. Это индивидуальный заказ: бесплатно покажем грубый макет и цену.",
            },
          ]}
        />
      </div>
    </section>
  );
}

export function LampsPage() {
  return (
    <main className="flex-1">
      <JsonLd data={soonPageData("Лампы: скоро", { name: "Лампы", path: "/lampy" })} />
      <Intro />
      <Features />
      <WaitingListSection subject=" на лампы" released="выйдут" />
      <OwnLamp />
      <Questions />
      <BottomBar href="/lampy#waitlist" label="Сообщить, когда выйдут" />
    </main>
  );
}
