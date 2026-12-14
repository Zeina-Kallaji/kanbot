import { differenceInCalendarDays, format, parseISO } from 'date-fns';

const short = (iso: string) => format(parseISO(iso), 'MMM d');

/** "Oct 26 – Nov 9", "Starts Oct 26", "Ends Nov 9" or "No dates set". */
export function formatSprintDates(startDate: string | null, endDate: string | null): string {
  if (startDate && endDate) return `${short(startDate)} – ${short(endDate)}`;
  if (startDate) return `Starts ${short(startDate)}`;
  if (endDate) return `Ends ${short(endDate)}`;
  return 'No dates set';
}

/** "3 days left", "Ends today", "2 days overdue", or null when there is no end date. */
export function formatSprintRemaining(endDate: string | null, today = new Date()): string | null {
  if (!endDate) return null;
  const daysLeft = differenceInCalendarDays(parseISO(endDate), today);
  if (daysLeft > 0) return `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`;
  if (daysLeft === 0) return 'Ends today';
  const overdue = Math.abs(daysLeft);
  return `${overdue} ${overdue === 1 ? 'day' : 'days'} overdue`;
}

/** Full timestamp for "Generated …" captions. */
export const formatDateTime = (iso: string) => format(parseISO(iso), 'PPp');

/** Next default sprint name: "Sprint N" after the highest existing number (SPR-1). */
export function nextSprintName(sprints: { name: string }[]): string {
  const numbers = sprints
    .map((sprint) => sprint.name.match(/^Sprint\s+(\d+)$/i)?.[1])
    .filter((number): number is string => Boolean(number))
    .map(Number);
  return `Sprint ${Math.max(sprints.length, ...numbers, 0) + 1}`;
}
