export const PHONE = { label: "+7 778 577 16 48", href: "tel:+77785771648" };
export const WHATSAPP = "https://wa.me/77785771648";
export const TELEGRAM = "https://t.me/duisenbay_n";

export const whatsappWith = (text: string) => `${WHATSAPP}?text=${encodeURIComponent(text)}`;
export const telegramWith = (text: string) => `${TELEGRAM}?text=${encodeURIComponent(text)}`;

export const GUARANTEE = "Перепечатаем бесплатно или вернём деньги, если брак или сломалось в доставке.";
