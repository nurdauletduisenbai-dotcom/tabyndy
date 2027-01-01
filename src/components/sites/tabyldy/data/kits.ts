export interface Kit {
  slug: string;
  title: string;
  lead: string;
  image: string;
  alt: string;
}

const kit = (slug: string, title: string, lead: string, place = title): Kit => ({
  slug,
  title,
  lead,
  image: `/sites/tabyldy/img/nabory/${slug}-bolshoj-skoro.jpg`,
  alt: `Размытый макет набора из кубиков: ${place}`,
});

/** Brick kits of places in Almaty. None is on sale yet, so every picture is blurred. */
export const kits: Kit[] = [
  kit(
    "gostinica-kazakhstan",
    "Гостиница «Казахстан»",
    "Главная высотка Алматы на полку.",
    "гостиница «Казахстан»",
  ),
  kit("medeu", "Медеу", "Высокогорный каток среди гор и елей.", "каток Медеу"),
  kit("kok-tobe", "Кок-Тобе", "Телебашня и колесо обозрения на холме над городом."),
  kit("kaindy", "Озеро Каинды", "Озеро, где ели растут прямо из воды.", "озеро Каинды"),
  kit("bao", "Большое Алматинское озеро", "Бирюзовое озеро между снежных вершин."),
];
