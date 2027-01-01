import { BottomBar } from "../bottom-bar";
import { priceText } from "../data/prices";
import { Timeline } from "../timeline";

function Intro() {
  return (
    <section className="wrap pb-14 pt-12 md:pb-20 md:pt-20">
      <h1 className="t-1">
        Сроки и <span className="accent">доставка.</span>
      </h1>
      <p className="lead mt-6">
        Дата на карточке уже включает превью и день на доставку по Астане, если вы ответите на превью в тот же
        день. Почта по Казахстану прибавит 3–4 дня.
      </p>
    </section>
  );
}

function Stages() {
  return (
    <section className="wrap pb-16 md:pb-24" aria-label="Этапы заказа">
      <Timeline />
      <p className="micro mt-8">
        Пример для вещи со сроком изготовления 7 дней, если написать сегодня. На каждой карточке своя дата.
      </p>
    </section>
  );
}

const deliveries = [
  {
    title: "Курьер по Астане",
    before: "От ",
    get price() {
      return priceText("delivery.courier");
    },
    after: ", в день готовности или на следующий. Точную цену скажем после адреса.",
  },
  {
    title: "По Казахстану",
    before: "Почтой от ",
    get price() {
      return priceText("delivery.post");
    },
    after: ", 3–4 дня. Рамки едут в жёсткой коробке.",
  },
];

const payments = [
  "Предоплата 50\u00a0% после того, как вы утвердите превью. Остаток при получении или перед отправкой почтой.",
  "Вещь по вашей идее и упаковка: грубый макет и цена бесплатно, предоплата 50\u00a0% перед детальной моделью.",
  "Оплата по ссылке Kaspi Pay на счёт ИП. Фискальный чек приходит автоматически.",
  "Партии для компаний и клубов: оплату и документы согласуем до начала работы.",
];

function Terms() {
  return (
    <section className="section border-t border-line pt-14 md:pt-20">
      <div className="wrap">
        <div className="legal">
          <h2 className="mt-0!">Доставка</h2>
          <table>
            <tbody>
              <tr>
                <th>Самовывоз, Астана</th>
                <td>
                  <span className="num">0 ₸</span>. Адрес и время договорим в WhatsApp.
                </td>
              </tr>
              {deliveries.map(({ title, before, price, after }) => (
                <tr key={title}>
                  <th>{title}</th>
                  <td>
                    {before}
                    <span className="num">{price}</span>
                    {after}
                  </td>
                </tr>
              ))}
              <tr>
                <th>Сертификат</th>
                <td>
                  Сертификат на сумму пришлём в WhatsApp или на e-mail сразу после оплаты, в часы работы:
                  пн–сб 10:00–19:00. Бесплатно. На гору так же: пришлём личную ссылку, а QR покажете со своего
                  телефона. Пластиковая открытка едет как обычный заказ.
                </td>
              </tr>
            </tbody>
          </table>
          <h2>Оплата Kaspi после превью.</h2>
          <ul>
            {payments.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <h2>Если что-то не так</h2>
          <p>
            Перепечатаем бесплатно или вернём деньги, если брак или сломалось в доставке. Напишите в течение
            14 дней после получения и приложите фото.
          </p>
        </div>
      </div>
    </section>
  );
}

export function DeliveryPage() {
  return (
    <main className="flex-1">
      <Intro />
      <Stages />
      <Terms />
      <BottomBar href="/podbor" label="Подобрать подарок" />
    </main>
  );
}
