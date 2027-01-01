"use client";

import { useFormStatus } from "react-dom";
import { changeStatus } from "@/app/zayavki/actions";
import { capitalize } from "@/lib/orders/present";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orders/statuses";

interface StatusButtonsProps {
  number: string;
  status: OrderStatus;
}

function Buttons({ status }: { status: OrderStatus }) {
  const { pending, data } = useFormStatus();
  const current = pending ? data.get("status") : status;
  return ORDER_STATUSES.map((option) => (
    <button
      key={option}
      type="submit"
      name="status"
      value={option}
      className="chip"
      aria-pressed={option === current}
      disabled={pending || option === status}
    >
      {capitalize(option)}
    </button>
  ));
}

export function StatusButtons({ number, status }: StatusButtonsProps) {
  return (
    <form action={changeStatus} className="chips" role="group" aria-label={`Статус заявки ${number}`}>
      <input type="hidden" name="number" value={number} />
      <Buttons status={status} />
    </form>
  );
}
