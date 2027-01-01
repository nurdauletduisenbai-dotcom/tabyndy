import Image from "next/image";
import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { runnerGifts } from "../data/articles";
import { getProduct } from "../data/products";
import { articleData } from "../data/structured-data";
import { JsonLd } from "../json-ld";
import { PriceLine } from "../price-line";
import { ProductTile } from "../product-tile";

const runners = [
  {
    title: "Новичок.",
    text: " Бегает меньше года. Пригодится почти всё: от носков до первого старта. Дарите полезное.",
  },
  {
    title: "Любитель со стартами.",
    text: " Есть медали, есть планы на сезон. Ценит всё, что связано со своими забегами.",
  },
  { title: "Трейлраннер.", text: " Горы, набор высоты, длинные дистанции. Любит карты и рельеф." },
];

const mountains = ["kamennaya-vershina", "relief-vershiny", "trejlmap-na-dube"];

const neededForMap = [
  {
    title: "Маршрут.",
    text: " GPX-файл из Strava, Garmin Connect или другого приложения с тренировками. Подойдёт и ссылка на тренировку. Для официального забега файл не нужен: напишите название, год и дистанцию.",
  },
  {
    title: "Время.",
    text: " Лучше официальное, из протокола забега. Его обычно публикует организатор. Часы часто показывают чуть другую дистанцию и время, а на вещи хочется точную цифру.",
  },
  {
    title: "Имя и подпись.",
    text: " Имя так, как его пишет сам человек. Можно добавить короткую строку: «Первый марафон» или дату старта.",
  },
];

const avoid = [
  { title: "Кроссовки и одежду без примерки.", text: " Размеры у разных марок не совпадают." },
  { title: "Гаджеты чужой системы.", text: " Часы, наушники и датчики должны дружить с тем, что уже есть." },
  { title: "Беговую дорожку домой без просьбы.", text: " Многие бегуны любят именно улицу и горы." },
  { title: "Шуточные кружки и футболки «про бег».", text: " Обычно они уходят на дальнюю полку." },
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
              Что подарить бегуну: 12 идей от полезного до памятного
            </h1>
            <p className="micro num">
              <time dateTime="2026-11-17">17 ноября 2026</time> · 7 мин чтения
            </p>
            <p className="lead max-w-[52ch]">
              Бегуну легко подарить ерунду: ещё одну футболку или кружку с шуткой. Собрали 12 идей. Сначала
              полезные для тренировок, потом памятные. Пять из них делаем мы, остальные советуем.
            </p>
          </div>
          <div className="tile-ph aspect-square sm:aspect-[4/3] lg:col-span-5 lg:aspect-[4/5]">
            <Image
              src="/sites/tabyldy/img/route/wall_almaty_marathon.jpg"
              alt="Рельеф трассы Almaty Marathon 2026 в рамке на стене: линия маршрута, время, темп, дистанция"
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
        </header>
        <div className="post mt-12 md:mt-16">
          <h2 id="kakoj-begun">Сначала поймите, кому дарите</h2>
          <p>
            Подарок бегуну зависит не от бюджета, а от того, как давно и как серьёзно человек бегает. Примерно
            так:
          </p>
          <ul>
            {runners.map(({ title, text }) => (
              <li key={title}>
                <strong>{title}</strong>
                {text}
              </li>
            ))}
          </ul>
          <p>
            Бегунье подходят те же идеи. Разница только в размерах одежды и обуви, и это ещё один повод не
            угадывать их вслепую.
          </p>
          <p>
            И главный вопрос: старт впереди или уже позади? Перед стартом дарите то, что поможет пробежать.
            После финиша то, что сохранит память о забеге.
          </p>
          <p>Ниже 12 идей. Первые семь мы не делаем, но советуем. Последние пять делаем сами.</p>
          <h2 id="poleznoe">Полезное: для тренировок</h2>
          <h3 id="noski">
            <span className="post-n num">01</span>Носки, гели и другие расходники
            <span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Беговые носки снашиваются быстро. Гели, солевые таблетки и тейп заканчиваются. Это подарок,
            который точно используют, а не поставят на полку.
          </p>
          <p>
            Узнайте размер и любимую марку. Несколько пар хороших носков без швов радуют бегуна больше, чем
            кажется со стороны.
          </p>
          <p>
            С гелями проще всего: посмотрите, какие уже лежат дома, и купите коробку таких же. Новый вкус
            перед стартом пробовать не принято. Компрессионные гетры дарите, только если ими уже пользуются.
          </p>
          <h3 id="svet">
            <span className="post-n num">02</span>Налобный фонарь и светоотражающий жилет
            <span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Зимой в Алматы темнеет рано, и многие бегают в темноте. Налобный фонарь освещает дорогу. Жилет со
            светоотражателями делает бегуна заметным для водителей.
          </p>
          <p>
            Особенно пригодится тем, кто бегает до работы или поздно вечером. Ещё одна мелочь для зимы: тонкие
            беговые перчатки и бафф. Они теряются часто, и запасная пара всегда кстати.
          </p>
          <h3 id="poyas">
            <span className="post-n num">03</span>Пояс или жилет для бега
            <span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Телефон, ключи, гель, вода. На длинной тренировке всё это надо куда-то деть. Узкий пояс подходит
            для пробежек до 10–15 км. Жилет с флягами нужен на марафон и в горы.
          </p>
          <p>Если сомневаетесь, берите пояс. Он проще и подходит почти всем.</p>
          <h3 id="chasy">
            <span className="post-n num">04</span>Часы или нагрудный пульсометр
            <span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Самый дорогой и самый рискованный подарок в списке. У бегунов обычно уже есть привычная система:
            Garmin, Coros, Polar, Suunto или Apple. Часы другой марки могут остаться в коробке, потому что вся
            история тренировок живёт в другом приложении.
          </p>
          <p>
            Дарите часы, только если точно знаете нужную модель. Нагрудный пульсометр дешевле. Он точнее
            датчика на запястье и работает с большинством часов.
          </p>
          <h3 id="magazin">
            <span className="post-n num">05</span>Сертификат в беговой магазин
            <span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Кроссовки без примерки не дарят. Колодка, размер, амортизация: всё это очень личное. Даже ту же
            модель в новой версии бегун сначала меряет.
          </p>
          <p>
            Сертификат решает задачу. Бегун сам выберет пару, а подарок всё равно будет от вас. Положите его в
            коробку вместе с парой носков, чтобы было что открыть.
          </p>
          <h3 id="massazh">
            <span className="post-n num">06</span>Массажный ролик или спортивный массаж
            <span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            После длинных тренировок мышцы забиваются. Массажный ролик стоит недорого и служит годами. Его
            используют дома после каждой длинной пробежки.
          </p>
          <p>
            Сеанс у спортивного массажиста дороже. Зато после марафона о нём вспоминают с благодарностью.
            Хорошо подарить его на неделю после старта.
          </p>
          <h3 id="slot">
            <span className="post-n num">07</span>Регистрация на старт
            <span className="post-tag">не делаем сами</span>
          </h3>
          <p>
            Оплатите стартовый взнос на забег, о котором давно идёт речь: Almaty Marathon, Almaty Half
            Marathon, City Run, Tengri Ultra для трейлраннеров или старт в другом городе и стране.
          </p>
          <p>
            <strong>Тонкость.</strong> Регистрацию обычно оформляет сам участник, а на популярные старты места
            могут закончиться. Заранее узнайте нужную дистанцию. Уточните правила: передать регистрацию на
            другое имя можно не везде.
          </p>
          <p>
            Если вы тоже бегаете или давно хотите начать, зарегистрируйтесь вместе, например на 5 или 10 км.
            Тогда подарок станет общим утром на старте.
          </p>
          <p>
            Когда примерно пройдут старты 2027 года, написано на <Link href="/beg">странице для бегунов</Link>
            . Даты сверяйте у организаторов.
          </p>
          <h2 id="pamyatnoe">Памятное: про свои забеги</h2>
          <p>
            Медали лежат в ящике. Время хранится в приложении. А хочется, чтобы старт был виден. Эти пять
            вещей делаем мы. Для официального забега хватит названия и года, для своего маршрута нужен GPX или
            ссылка на тренировку.
          </p>
          <h3 id="brelok">
            <span className="post-n num">08</span>Брелок-гора, которая щёлкает
          </h3>
          <p>
            Маленькая гора с любимой тропой. Рельеф сделан по карте высот. Нажимаете на вершину, и она
            щёлкает. Спереди высота, дата или имя.
          </p>
          <p>
            Подходит трейлраннеру и тому, кто ходит в горы. Вершину можно выбрать на сайте и сразу нажать.
          </p>
          <Link href="/podarki/brelok-gora" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/brelki/gora.jpg"
                alt="Гора-кликер"
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 005</span>
              <span className="tile-name">Гора-кликер</span>
              <PriceLine product={getProduct("brelok-gora")} className="text-[0.9375rem]" />
              <span className="pick-note">Ваша вершина на ключах. Нажимаете на гору, и она щёлкает</span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h3 id="tajl">
            <span className="post-n num">09</span>Тайл с любимой пробежкой
          </h3>
          <p>
            Квадрат с рельефом и линией маршрута. Это не обязательно старт. Подойдёт любимая утренняя петля,
            первая пробежанная десятка или пробежка в отпуске у моря.
          </p>
          <p>
            Нужен GPX-файл или ссылка на тренировку в Strava. Тайлы удобно собирать в серию на полке: по
            одному на каждый важный забег.
          </p>
          <Link href="/podarki/tajl-lyuboj-marshrut" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/gen/route_tile.jpg"
                alt={"Тайл «любой маршрут» 120\u00a0мм"}
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 004</span>
              <span className="tile-name">Тайл «любой маршрут» 120&nbsp;мм</span>
              <PriceLine product={getProduct("tajl-lyuboj-marshrut")} className="text-[0.9375rem]" />
              <span className="pick-note">
                Рельеф с вашей пробежкой, походом или заездом, подпись: дистанция, время, дата
              </span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h3 id="medalnica">
            <span className="post-n num">10</span>Именная медальница
          </h3>
          <p>
            Планка с именем и силуэтом гор или линией маршрута, под ней крючки для медалей. Надпись на русском
            или казахском, например «Менің жетістіктерім», то есть «Мои достижения».
          </p>
          <p>
            Медальница нужна, когда медалей уже несколько и они лежат в коробке. Есть детская версия с полкой
            для кубков: для юных бегунов, пловцов и футболистов. Повесьте её вместе с получателем: первая
            медаль на крючке тоже часть подарка.
          </p>
          <Link href="/podarki/medalnica-imennaya" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/gen/medal_hanger.jpg"
                alt="Именная медальница"
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 003</span>
              <span className="tile-name">Именная медальница</span>
              <PriceLine product={getProduct("medalnica-imennaya")} className="text-[0.9375rem]" />
              <span className="pick-note">
                Силуэт вида спорта, имя, пять крючков. Детская с полкой для кубков
              </span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h3 id="gory">
            <span className="post-n num">11</span>Рельеф горы или карта трейла на дубе
          </h3>
          <p>
            Для тех, кто бегает в горах. «Каменная вершина»: гора с красной линией маршрута на плите из
            натурального камня. Спереди надпись: вершина, высота, километры.
          </p>
          <p>
            Вариант проще: кусок рельефа без рамки на рабочий стол. Кок-Жайляу, пик Фурманова, трасса Tengri
            Ultra или любой маршрут по GPX.
          </p>
          <p>
            Ещё есть карта трейла на дубе. На дубовой доске напечатанный рельеф местности, сверху объёмная
            линия трека. Внизу имя, дистанция, набор высоты и время. Образец этой вещи ещё в работе.
          </p>
          <div className="post-wide grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
            {mountains.map((slug) => (
              <ProductTile key={slug} slug={slug} sizes="(min-width: 768px) 220px, 50vw" />
            ))}
          </div>
          <h3 id="relief">
            <span className="post-n num">12</span>Рельеф трассы с именем и временем
          </h3>
          <p>
            Наш главный подарок бегуну. Рельеф города с линией трассы, имя и результат: время, темп,
            дистанция. Марафон, полумарафон или 10 км в раме на стене.
          </p>
          <p>
            <strong>Как это устроено.</strong> Вы выбираете забег, вписываете имя и время. Трассу находим
            сами, превью показываем до печати. Карту можно <Link href="/beg">собрать на сайте</Link> и сразу
            увидеть, как она выглядит.
          </p>
          <p>Раму вешают в коридоре или над рабочим столом, там, где её видно каждый день.</p>
          <p>
            Если старт уже прошёл, это не проблема: впишем время с финиша. Превью присылаем за 1–2 дня. Срок
            изготовления считаем после вашего «да» и предоплаты. Дата на карточке уже включает превью.
          </p>
          <Link href="/podarki/relief-trassy-s-medalyu" className="pick post-wide group">
            <div className="tile-ph">
              <Image
                src="/sites/tabyldy/img/route/wall_almaty_marathon.jpg"
                alt="Рельеф трассы с именем и временем"
                fill
                sizes="132px"
                className="object-cover"
              />
            </div>
            <div className="pick-body">
              <span className="micro num">№ 001</span>
              <span className="tile-name">Рельеф трассы с именем и временем</span>
              <PriceLine product={getProduct("relief-trassy-s-medalyu")} className="text-[0.9375rem]" />
              <span className="pick-note">
                Рельеф города, линия маршрута, имя и результат в раме 40 × 50 см
              </span>
              <span className="pick-go">
                <span className="link">Смотреть вещь</span>
              </span>
            </div>
          </Link>
          <h2 id="dannye">Что собрать для памятного подарка</h2>
          <p>Для рельефа, тайла или брелока нужны три вещи. Их можно собрать тайком, не испортив сюрприз.</p>
          <ol>
            {neededForMap.map(({ title, text }) => (
              <li key={title}>
                <strong>{title}</strong>
                {text}
              </li>
            ))}
          </ol>
          <p>
            Спросить про результат можно невзначай: «А какое у тебя было время на последнем старте?» Бегуны
            обычно отвечают на этот вопрос охотно и с подробностями.
          </p>
          <h2 id="gruppe">Подарок беговой группе или тренеру</h2>
          <p>
            Если бегаете компанией, после общего старта можно сделать каждому брелок-гору. Спереди личное
            время каждого, а гора на ключах у всех одна.
          </p>
          <p>
            Тренеру от группы подойдёт <Link href="/podarki/medalnica-imennaya">медальница</Link> с именем или{" "}
            <Link href="/podarki/priz-imennoj">именной приз</Link> с надписью от всех учеников.
          </p>
          <h2 id="besplatno">И один подарок бесплатно</h2>
          <p>
            Приезжайте на трассу болеть. Узнайте стартовый номер и примерное время, встаньте на последних
            километрах. Там тяжелее всего.
          </p>
          <p>
            Возьмите плакат с именем крупными буквами, термос и тёплую куртку на после финиша. Такой финиш
            вспоминают годами.
          </p>
          <p>
            Если старт в другом городе, договоритесь с друзьями бегуна: пусть на финише кто-то держит плакат
            от вас.
          </p>
          <h2 id="ne-darit">Что лучше не дарить</h2>
          <ul>
            {avoid.map(({ title, text }) => (
              <li key={title}>
                <strong>{title}</strong>
                {text}
              </li>
            ))}
          </ul>
          <h2 id="za-minutu">Как выбрать за минуту</h2>
          <ul>
            <li>Старт впереди: пояс, фонарь, массаж после забега, регистрация.</li>
            <li>
              Старт позади: <Link href="/podarki/relief-trassy-s-medalyu">рельеф трассы</Link>,{" "}
              <Link href="/podarki/brelok-gora">брелок-гора</Link> или{" "}
              <Link href="/podarki/tajl-lyuboj-marshrut">тайл</Link>.
            </li>
            <li>
              Медалей много: <Link href="/podarki/medalnica-imennaya">медальница</Link>.
            </li>
            <li>
              Бегает в горах: <Link href="/podarki/kamennaya-vershina">каменная вершина</Link> или{" "}
              <Link href="/podarki/relief-vershiny">рельеф горы</Link>.
            </li>
            <li>
              Не знаете, что уже есть: сертификат в беговой магазин или{" "}
              <Link href="/podarki/sertifikat">наш сертификат</Link>.
            </li>
          </ul>
        </div>
        <aside
          className="mt-16 grid max-w-[68ch] gap-5 rounded-tile bg-plaster p-6 md:mt-20 md:p-10"
          aria-labelledby="cta-h"
        >
          <h2 id="cta-h" className="t-3">
            Не уверены, что выбрать?
          </h2>
          <p className="max-w-[46ch] text-[1.0625rem] leading-[1.55]">
            Ответьте на несколько вопросов: какой повод, кому, что любит и сколько потратить. Покажем, что
            подойдёт.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/podbor" className="btn">
              Подобрать подарок
            </Link>
            <Link href="/podarki/relief-trassy-s-medalyu" className="btn btn-2">
              Смотреть рельеф трассы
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
                href="/blog/chto-podarit-mame-na-den-rozhdeniya"
                className="group grid grid-cols-[88px_1fr] items-center gap-4"
              >
                <div className="tile-ph">
                  <Image
                    src="/sites/tabyldy/img/gen/place_relief.jpg"
                    alt=""
                    fill
                    sizes="88px"
                    className="object-cover"
                  />
                </div>
                <span className="grid gap-1">
                  <span className="tile-name">
                    Что подарить маме на день рождения: идеи, которые запомнятся
                  </span>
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

export function RunnerGiftsArticle() {
  return (
    <main className="flex-1 pt-8 pb-16 md:pt-14 md:pb-24">
      <JsonLd data={articleData(runnerGifts)} />
      <Article />
      <BottomBar href="/podbor" label="Подобрать подарок" />
    </main>
  );
}
