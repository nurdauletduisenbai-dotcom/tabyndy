export const ORDER_STATUSES = ["новая", "в работе", "готово"] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const isOrderStatus = (value: unknown): value is OrderStatus =>
  ORDER_STATUSES.some((status) => status === value);

/** Order numbers look like "270114-4F2A9C". */
export const isOrderNumber = (value: unknown): value is string =>
  typeof value === "string" && /^\d{6}-[0-9A-F]{6}$/.test(value);
