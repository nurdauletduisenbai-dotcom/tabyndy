import Image from "next/image";
import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { motherGifts } from "../data/articles";
import { getProduct } from "../data/products";
import { articleData } from "../data/structured-data";
import { JsonLd } from "../json-ld";
import { PriceLine } from "../price-line";

const questions = [
  {
    title: "Чем она занята в свободный вечер?",
    text: " Сад, книги, сериалы, прогулки, внуки. Подарок, который продолжает любимое занятие, не будет пылиться.",
  },
  {
    title: "О чём она вспоминает чаще всего?",
    text: " Родной город, дом детства, свадьба, первые годы с детьми. Такие вещи трогают сильнее дорогих.",
  },
  {
    title: "Что она давно хотела, но себе не купит?",
    text: " Мамы часто откладывают своё на потом. Подарок может закрыть это «потом».",
  },
];

const fromAfar = [
  "Позвоните по видео утром, пока день только начался.",
  "Закажите цветы или торт из местной кондитерской на её адрес.",
  "Отправьте письмо обычной почтой заранее. Конверт с вашим почерком в почтовом ящике трогает сильнее сообщения.",
  "Попросите брата, сестру или соседку вручить подарок от вас лично и снять это на видео.",
];

const avoid = [
  { title: "Подарки-намёки.", text: " Весы, крем «от возраста», абонемент в зал, о котором она не просила." },
  {
    title: "Вещи для хозяйства вместо вещей для неё.",
    text: " Сковорода тоже подарок, но не на день рождения.",
  },
  {
    title: "Слишком дорогое без её желания.",
    text: " Мама может переживать, что вы потратились, вместо того чтобы радоваться.",
  },
  {
    title: "Деньги без слов.",
    text: " Если дарите деньги, добавьте открытку и скажите, на что они: на поездку, на новую кухню, на её давнюю мечту.",
  },
];

const noteIdeas = [
  "Кому и от кого: «Маме. От Айгерим, Арсена и внуков».",
  "Одно конкретное воспоминание вместо общих пожеланий.",
  "Дата. Через годы она станет важнее, чем кажется сейчас.",
];

function Article() {
  return (
    <div className="wrap">
      <article>
        <header className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-x-6">
          <div className="grid gap-5 lg:col-span-7">
            <nav aria-label="Навигация по разделам" className="micro">
              <ol className="flex flex-wrap gap-x-2">
                <li>
                  <Link href="/" className="link-nav">
                    Главная
                  </Link>
                </li>
                <li aria-hidden>/</li>
                <li>
                  <Link href="/blog" className="link-nav">
                    Блог
                  </Link>
                </li>
              </ol>
            </nav>
            <h1 className="t-2 max-w-[20ch] text-[clamp(2.125rem,5vw,3.75rem)]">
              Что подарить маме на день рождения: идеи, которые запомнятся
            </h1>
            <p className="micro num">
              <time dateTime="2026-11-17">17 ноября 2026</time> · 7 мин чтения
            </p>
            <p className="lead max-w-[52ch]">
              Мама почти всегда говорит «мне ничего не надо». Это не значит, что подарок не важен. Собрали
              идеи по четырём бюджетам: что-то делаем мы, что-то нет, и это отмечено.
            </p>
          </div>
          <div className="tile-ph aspect-square sm:aspect-[4/3] lg:col-span-5 lg:aspect-[4/5]">
            <Image
              src="/sites/tabyldy/img/gen/place_relief.jpg"
              alt="Рельеф Алматы на комоде: улицы и горы в объёме, метка в нужной точке и подпись"
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
        </header>
        <div className="post mt-12 md:mt-16">
          <h2 id="voprosy">Сначала три вопроса</h2>
          <p>Подарок маме начинается не с магазина. Он начинается с пяти минут тишины и трёх вопросов.</p>
          <ol>
            {questions.map(({ title, text }) => (
              <li key={title}>
                <strong>{title}</strong>
                {text}
              </li>
            ))}
          </ol>
          <p>
            И ещё одно правило. Подарок должен быть про неё, а не про хозяйство. Мультиварка подходит, только
            если она сама о ней просила.
          </p>
          <p>
            Ниже идеи по четырём бюджетам. Часть из них делаем мы. Остальные не делаем, но советуем: они
            помечены.
          </p>
          <h2 id="do-5000">До 5 000&nbsp;₸</h2>
          <p>Маленький бюджет не значит слабый подарок. Здесь решает внимание, а не сумма.</p>
          <h3 id="pismo">
            Письмо от руки<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Напишите, за что вы ей благодарны. Конкретно: случай из детства, её фразу, которую помните до сих
            пор, день, когда она вас выручила. Хватит одной страницы.
          </p>
          <p>
            Такое письмо хранят годами в шкатулке с документами. Это самая дешёвая идея в списке. И часто
            самая сильная.
          </p>
          <h3 id="albom">
            Альбом с напечатанными фото<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Выберите 20–30 снимков, которые живут только в телефоне. Напечатайте их в фотоцентре и соберите в
            альбом. На обороте подпишите год и место.
          </p>
          <p>
            Маме проще листать альбом за чаем, чем искать фото в галерее. А внуки будут листать его вместе с
            ней.
          </p>
          <h3 id="vremya">
            Полдня вместе без телефона<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Сходите с ней туда, куда она давно звала. На базар за любимыми продуктами, в парк, в гости к тёте.
            Заранее скажите, что это и есть подарок. Не «заодно», а специально.
          </p>
          <h3 id="brelok">Брелок-юрта, который щёлкает</h3>
          <p>
            Маленькая юрта на ключах от дома. Нажимаете на купол, и она щёлкает. Если мама водит, есть
            мини-коробка передач с номером её машины.
          </p>
          <Link href="/podarki/brelok-yurta" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/brelki/yurta.jpg"
                alt="Юрта-кликер"
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 006</span>
              <span className="tile-name">Юрта-кликер</span>
              <PriceLine product={getProduct("brelok-yurta")} className="text-[0.9375rem]" />
              <span className="pick-note">Решётка кереге, двери и шаңырақ. Цвета на выбор.</span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h2 id="5000-25000">5 000–25 000&nbsp;₸</h2>
          <p>Здесь больше всего вариантов. В этом бюджете уже можно сделать вещь только для неё.</p>
          <h3 id="nochnik">Ночник с семейным фото</h3>
          <p>
            Тонкая белая пластина. Пока свет выключен, это просто ночник. Включаете, и в толщине пластика
            проявляется фотография. Такой ночник ставят у кровати или на полку с семейными фото.
          </p>
          <p>
            <strong>Какое фото выбрать.</strong> Лучше всего выходят крупные лица и контрастный свет. Мама с
            внуками, родители в молодости, вся семья за одним столом. Тёмные и мелкие групповые снимки выходят
            хуже.
          </p>
          <Link href="/podarki/nochnik-litofaniya" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/gen/night_light.jpg"
                alt="Ночник с вашим фото"
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 007</span>
              <span className="tile-name">Ночник с вашим фото</span>
              <PriceLine product={getProduct("nochnik-litofaniya")} className="text-[0.9375rem]" />
              <span className="pick-note">
                Литофания: фото проявляется при включении. Тёплая подсветка от USB. Образец ещё в работе.
              </span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h3 id="mesto">Рельеф места, где всё началось</h3>
          <p>
            Дом, где она выросла. Двор в Астане, где вы гуляли детьми. Аул бабушки. Набережная, где она
            познакомилась с папой. Мы печатаем это место в объёме: настоящий рельеф улиц или гор, метка в
            нужной точке и подпись.
          </p>
          <p>
            Для заказа нужен только адрес или точка на карте. Простой вариант ставится на стол. Если бюджет
            больше, выберите рамку 20 × 20 см.
          </p>
          <Link href="/podarki/relief-znachimogo-mesta" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/gen/place_relief.jpg"
                alt="Рельеф значимого места"
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 011</span>
              <span className="tile-name">Рельеф значимого места</span>
              <PriceLine product={getProduct("relief-znachimogo-mesta")} className="text-[0.9375rem]" />
              <span className="pick-note">
                Где встретились, где выросли, где сделали предложение: кусочек города или гор в объёме
              </span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h3 id="figurka">Фигурка мамы по фото</h3>
          <p>
            Маленькая мама в любимом пальто, с чашкой чая или с книгой. Это не портрет один в один, а
            мультяшная версия: большая голова, узнаваемая причёска, очки, её вещи в руках.
          </p>
          <p>
            Сначала мы показываем рисунок, потом 3D-превью. Печатаем только после вашего «да». Фигурка
            делается дольше других вещей, поэтому закладывайте запас по времени.
          </p>
          <Link href="/podarki/figurka-po-foto" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/gen/figure_desk.jpg"
                alt={"Фигурка по фото, 10\u00a0см"}
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 008</span>
              <span className="tile-name">Фигурка по фото, 10&nbsp;см</span>
              <PriceLine product={getProduct("figurka-po-foto")} className="text-[0.9375rem]" />
              <span className="pick-note">
                Мультяшная версия человека: причёска, очки, одежда как на фото
              </span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h3 id="master">
            Мастер-класс на двоих<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Керамика, живопись, флористика, выпечка. Многие мамы говорят «вот бы попробовать» и не пробуют
            годами. Купите разовое занятие на двоих и сходите вместе. Это и новое умение, и время с вами.
          </p>
          <p>Курс на несколько месяцев лучше не дарить сразу. Сначала проверьте, понравится ли.</p>
          <h2 id="25000-50000">25 000–50 000&nbsp;₸</h2>
          <p>Это бюджет для впечатлений. Или для подарка от двух-трёх детей вместе.</p>
          <h3 id="teatr">
            Вечер в театре или на концерте<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Опера и балет, драмтеатр, концерт её любимого исполнителя. Важно не просто подарить билеты, а
            пойти вместе. Заберите её из дома, поужинайте после. Часто вечер с вами важнее самого спектакля.
          </p>
          <h3 id="fotosessiya">
            Семейная фотосессия<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Студия или прогулка с фотографом, все поколения в одном кадре. Через десять лет эти снимки станут
            дороже любой вещи. Назначьте дату заранее, чтобы собрались все.
          </p>
          <p>
            Один кадр из съёмки потом можно превратить в{" "}
            <Link href="/podarki/nochnik-litofaniya">ночник с фото</Link>. Это хороший второй подарок на
            следующий праздник.
          </p>
          <h3 id="gory">
            День за городом<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Медеу, Шымбулак, Большое Алматинское озеро, Чарынский каньон. Поездка на день с обедом в месте,
            которое она выберет сама.
          </p>
          <p>
            Если маме тяжело много ходить, выбирайте место, куда можно доехать почти до самой точки. На
            Шымбулак, например, поднимает канатная дорога.
          </p>
          <p>
            Из наших вещей в этот бюджет попадают большие варианты:{" "}
            <Link href="/podarki/relief-znachimogo-mesta">рельеф значимого места</Link> в рамке или{" "}
            <Link href="/podarki/figurka-po-foto">фигурка мамы и папы вместе</Link>. Точная цена варианта
            видна на странице вещи.
          </p>
          <h2 id="ot-50000">От 50 000&nbsp;₸</h2>
          <p>
            Большой бюджет легко потратить на большую технику. Но технику мама может купить и сама. Подумайте
            о том, на что она сама никогда не решится.
          </p>
          <h3 id="poezdka">
            Поездка, которую она откладывала<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Санаторий в Сарыагаше, Бурабай, Иссык-Куль, Туркестан. Или поездка в её родной город, куда она
            давно не доезжала.
          </p>
          <p>
            Возьмите на себя всё: билеты, жильё, дорогу до вокзала. От мамы нужна только сумка. Если можете,
            поезжайте с ней хотя бы на пару дней.
          </p>
          <h3 id="skladchina">
            Один большой подарок от всех детей<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Когда детей несколько, один большой подарок запоминается лучше трёх средних. Договоритесь заранее,
            кто собирает деньги и кто заказывает. Положите внутрь открытку, подписанную всеми, включая внуков.
          </p>
          <h2 id="yubiley">Юбилей: 60 лет и мерейтой</h2>
          <p>
            Мерейтой, то есть юбилей, в Казахстане часто отмечают тоем: большим праздником с роднёй и гостями.
            Конверты на тое привычны. Но конверт потратят, а вещь останется.
          </p>
          <h3 id="tablichka">Памятная табличка к юбилею</h3>
          <p>
            Имя мамы, дата и слова от детей объёмными буквами. Текст на казахском или русском, шрифт и
            орнамент на выбор. Табличку вручают на тое, а потом она стоит дома на видном месте.
          </p>
          <Link href="/podarki/tablichka-k-toyu" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/gen/plaque_toi.jpg"
                alt="Памятная табличка к тою"
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 012</span>
              <span className="tile-name">Памятная табличка к тою</span>
              <PriceLine product={getProduct("tablichka-k-toyu")} className="text-[0.9375rem]" />
              <span className="pick-note">
                Имя, дата и событие объёмными буквами: тұсаукесер, свадьба, юбилей
              </span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h3 id="video">
            Видео от родных из разных городов<span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Попросите родственников и её подруг записать по 30 секунд: одно воспоминание и одно пожелание.
            Соберите всё в один ролик. На тое его можно показать на экране, а дома пересматривать.
          </p>
          <p>
            Ещё одна идея для юбилея: рельеф её родного аула или города. Об этом чуть выше, в разделе про
            значимое место.
          </p>
          <p>
            <strong>Совет для тоя.</strong> Подумайте, как подарок будет выглядеть в руках на сцене и на фото.
            Табличку или рамку видно из зала. Маленькую вещь лучше подарить дома, в тишине.
          </p>
          <h2 id="srochno">Если до дня рождения пара дней</h2>
          <p>
            Так бывает. Письмо, альбом и совместный день можно успеть и за вечер. Билеты в театр приходят на
            почту сразу.
          </p>
          <p>
            Если хотите нашу вещь, посмотрите дату на карточке. Превью присылаем за 1–2 дня. Срок изготовления
            считаем после вашего «да» и предоплаты. Дата на карточке уже включает превью.
          </p>
          <h3 id="sertifikat">Сертификат, если времени не осталось</h3>
          <p>
            Сертификат на сумму пришлём сразу после оплаты, в часы работы: пн–сб 10:00–19:00. Мама сама
            выберет вещь и пришлёт фото или адрес места. Хороший вариант, когда вы не уверены, что ей
            понравится больше.
          </p>
          <Link href="/podarki/sertifikat" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/gen/sertifikat-iskra.jpg"
                alt="Подарочный сертификат"
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 014</span>
              <span className="tile-name">Подарочный сертификат</span>
              <PriceLine product={getProduct("sertifikat")} className="text-[0.9375rem]" />
              <span className="pick-note">
                На сумму от 5&nbsp;000&nbsp;₸, вещь человек выберет сам. Или на гору с интерактивным
                видеопоздравлением, от 35&nbsp;000&nbsp;₸
              </span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h2 id="daleko">Если вы живёте в другом городе</h2>
          <p>
            Подарок на расстоянии тоже работает. Главное, чтобы в этот день мама почувствовала, что вы рядом.
          </p>
          <ul>
            {fromAfar.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <p>
            Наши вещи отправляем почтой по Казахстану. Сроки и стоимость есть на странице{" "}
            <Link href="/dostavka">о доставке</Link>.
          </p>
          <h2 id="ne-darit">Чего лучше не дарить</h2>
          <ul>
            {avoid.map(({ title, text }) => (
              <li key={title}>
                <strong>{title}</strong>
                {text}
              </li>
            ))}
          </ul>
          <h2 id="podpis">Как подписать подарок</h2>
          <p>Подпись часто помнят дольше самой вещи. Пишите коротко и от себя.</p>
          <ul>
            {noteIdeas.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <p>
            Если сомневаетесь, с чего начать, откройте <Link href="/podarki">все подарки</Link> или пройдите
            короткий подбор ниже.
          </p>
        </div>
        <aside
          className="mt-16 grid max-w-[68ch] gap-5 rounded-tile bg-plaster p-6 md:mt-20 md:p-10"
          aria-labelledby="cta-h"
        >
          <h2 id="cta-h" className="t-3">
            Не нашли своё?
          </h2>
          <p className="max-w-[46ch] text-[1.0625rem] leading-[1.55]">
            Ответьте на несколько вопросов: какой повод, кому, что любит и сколько потратить. Покажем, что
            подойдёт.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/podbor" className="btn">
              Подобрать подарок
            </Link>
            <Link href="/podarki/relief-znachimogo-mesta" className="btn btn-2">
              Смотреть рельеф места
            </Link>
          </div>
        </aside>
        <section className="mt-16 border-t border-line pt-10 md:mt-20" aria-labelledby="more-h">
          <h2 id="more-h" className="t-3">
            Ещё в блоге
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2 md:gap-6">
            <li>
              <Link
                href="/blog/chto-podarit-begunu"
                className="group grid grid-cols-[88px_1fr] items-center gap-4"
              >
                <div className="tile-ph">
                  <Image
                    src="/sites/tabyldy/img/route/wall_almaty_marathon.jpg"
                    alt=""
                    fill
                    sizes="88px"
                    className="object-cover"
                  />
                </div>
                <span className="grid gap-1">
                  <span className="tile-name">Что подарить бегуну: 12 идей от полезного до памятного</span>
                  <span className="micro num">7 мин чтения</span>
                </span>
              </Link>
            </li>
          </ul>
        </section>
      </article>
    </div>
  );
}

export function MotherGiftsArticle() {
  return (
    <main className="flex-1 pt-8 pb-16 md:pt-14 md:pb-24">
      <JsonLd data={articleData(motherGifts)} />
      <Article />
      <BottomBar href="/podbor" label="Подобрать подарок" />
    </main>
  );
}
