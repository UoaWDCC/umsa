export const EVENT_TIME_ZONE = "Pacific/Auckland";
const parts = (value: number | Date) =>
  Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: EVENT_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(value)
      .map((p) => [p.type, p.value]),
  );
export function eventLocalInput(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(+date)) return "";
  const p = parts(date);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export function eventInputToIso(value: string) {
  const values = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!values) throw new Error("Choose an event date and time.");
  const [, y, m, d, h, min] = values.map(Number);
  const wanted = Date.UTC(y, m - 1, d, h, min);
  let timestamp = wanted;
  for (let i = 0; i < 3; i++) {
    const p = parts(timestamp);
    timestamp +=
      wanted - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  }
  const result = new Date(timestamp).toISOString();
  if (eventLocalInput(result) !== value)
    throw new Error(
      "That time does not exist in Auckland. Choose a different time.",
    );
  return result;
}
export function eventHasEnded(
  event: { eventDate: string; eventEndDate?: string },
  now = Date.now(),
) {
  if (!Number.isFinite(Date.parse(event.eventDate))) return true;
  if (event.eventEndDate && Number.isFinite(Date.parse(event.eventEndDate)))
    return +new Date(event.eventEndDate) < now;
  const p = parts(new Date(event.eventDate));
  const nextDay = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + 1))
    .toISOString()
    .slice(0, 10);
  return +new Date(eventInputToIso(`${nextDay}T00:00`)) <= now;
}
