export function price(p, count, rooms = 0, children = 0) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 999 ||
    !Number.isInteger(rooms) ||
    rooms < 0 ||
    rooms > count || (rooms > 0 && !p.supplement) ||
    !Number.isInteger(children) || children < 0 || children > count ||
    (children > 0 && !p.childPrice)
  )
    throw Error("Check traveller numbers and room options.");
  const base = (count - children) * p.price + children * (p.childPrice || 0),
    discount = p.discount && count >= p.threshold ? Math.round((base * p.discount) / 100) : 0,
    extra = rooms * p.nights * p.supplement,
    total = base - discount + extra,
    deposit = p.deposit == null ? null : p.deposit * count;
  return { base, discount, extra, total, deposit };
}
export const paid = (b) =>
    b.transactions.reduce((sum, t) => sum + (t.by ? t.amount : 0), 0),
  due = (b) => b.total - paid(b);
export const paymentStatus = (b) =>
  !paid(b)
    ? b.transactions.some((t) => t.by)
      ? "Refunded"
      : "Unpaid"
    : !due(b)
      ? "Fully paid"
      : paid(b) === b.deposit
        ? "Deposit received"
        : "Partially paid";
