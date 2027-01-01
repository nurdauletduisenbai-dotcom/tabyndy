import type { ArticleInfo } from "./structured-data";

export interface Article extends ArticleInfo {
  alt: string;
}

const dates = { published: "2026-11-17T09:00:00+05:00", modified: "2026-12-29T09:00:00+05:00" };

export const motherGifts: Article = {
  ...dates,
  path: "/blog/chto-podarit-mame-na-den-rozhdeniya",
  title: "Что подарить маме на день рождения: идеи, которые запомнятся",
  description:
    "Идеи подарка маме на день рождения и юбилей 60 лет по бюджетам: до 5 000 ₸, до 25 000 ₸, до 50 000 ₸ и больше. Вещи с фото и памятными местами, впечатления и время вместе.",
  image: "/sites/tabyldy/img/gen/place_relief.jpg",
  list: [
    { name: "Письмо от руки", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#pismo" },
    { name: "Альбом с напечатанными фото", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#albom" },
    { name: "Полдня вместе без телефона", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#vremya" },
    { name: "Брелок-юрта, который щёлкает", path: "/podarki/brelok-yurta" },
    { name: "Ночник с семейным фото", path: "/podarki/nochnik-litofaniya" },
    { name: "Рельеф места, где всё началось", path: "/podarki/relief-znachimogo-mesta" },
    { name: "Фигурка мамы по фото", path: "/podarki/figurka-po-foto" },
    { name: "Мастер-класс на двоих", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#master" },
    { name: "Вечер в театре или на концерте", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#teatr" },
    { name: "Семейная фотосессия", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#fotosessiya" },
    { name: "День за городом", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#gory" },
    { name: "Поездка, которую она откладывала", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#poezdka" },
    { name: "Один большой подарок от всех детей", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#skladchina" },
    { name: "Памятная табличка к юбилею", path: "/podarki/tablichka-k-toyu" },
    { name: "Видео от родных из разных городов", path: "/blog/chto-podarit-mame-na-den-rozhdeniya#video" },
    { name: "Сертификат, если времени не осталось", path: "/podarki/sertifikat" },
  ],
  alt: "Рельеф Алматы на комоде: улицы и горы в объёме, метка в нужной точке и подпись",
};

export const runnerGifts: Article = {
  ...dates,
  path: "/blog/chto-podarit-begunu",
  title: "Что подарить бегуну: 12 идей от полезного до памятного",
  description:
    "Что подарить бегуну или бегунье: 12 идей для новичка, марафонца и трейлраннера. От носков и фонаря до рельефа трассы с именем и временем.",
  image: "/sites/tabyldy/img/route/wall_almaty_marathon.jpg",
  list: [
    { name: "Носки, гели и другие расходники", path: "/blog/chto-podarit-begunu#noski" },
    { name: "Налобный фонарь и светоотражающий жилет", path: "/blog/chto-podarit-begunu#svet" },
    { name: "Пояс или жилет для бега", path: "/blog/chto-podarit-begunu#poyas" },
    { name: "Часы или нагрудный пульсометр", path: "/blog/chto-podarit-begunu#chasy" },
    { name: "Сертификат в беговой магазин", path: "/blog/chto-podarit-begunu#magazin" },
    { name: "Массажный ролик или спортивный массаж", path: "/blog/chto-podarit-begunu#massazh" },
    { name: "Регистрация на старт", path: "/blog/chto-podarit-begunu#slot" },
    { name: "Брелок-гора, которая щёлкает", path: "/podarki/brelok-gora" },
    { name: "Тайл с любимой пробежкой", path: "/podarki/tajl-lyuboj-marshrut" },
    { name: "Именная медальница", path: "/podarki/medalnica-imennaya" },
    { name: "Рельеф горы или карта трейла на дубе", path: "/podarki/kamennaya-vershina" },
    { name: "Рельеф трассы с именем и временем", path: "/podarki/relief-trassy-s-medalyu" },
  ],
  alt: "Рельеф трассы Almaty Marathon 2026 в рамке на стене: линия маршрута, время, темп, дистанция",
};

export const articles = [motherGifts, runnerGifts];
