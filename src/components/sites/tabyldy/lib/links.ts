/** The site this project is a copy of; its structured data keeps the original addresses. */
export const LIVE_SITE = "https://tabyldy.com";

export const PHONE = { label: "+7 708 207 08 00", href: "tel:+77082070800" };
export const WHATSAPP = "https://wa.me/77082070800";
export const TELEGRAM = "https://t.me/theirimshik";
export const INSTAGRAM = "https://instagram.com/tabyldy";

export const whatsappWith = (text: string) => `${WHATSAPP}?text=${encodeURIComponent(text)}`;
export const telegramWith = (text: string) => `${TELEGRAM}?text=${encodeURIComponent(text)}`;

export const GUARANTEE = "Перепечатаем бесплатно или вернём деньги, если брак или сломалось в доставке.";
