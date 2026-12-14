import { describe, expect, it } from 'vitest';
import { formatSprintDates, formatSprintRemaining, nextSprintName } from './sprintFormat';

describe('nextSprintName', () => {
  it('starts at Sprint 1', () => {
    expect(nextSprintName([])).toBe('Sprint 1');
  });

  it('follows the highest "Sprint N", even after deletions or renames', () => {
    expect(nextSprintName([{ name: 'Sprint 1' }, { name: 'Sprint 4' }])).toBe('Sprint 5');
    expect(nextSprintName([{ name: 'Launch' }, { name: 'Polish' }])).toBe('Sprint 3');
  });
});

describe('formatSprintDates', () => {
  it('formats a full range, one side, or none', () => {
    expect(formatSprintDates('2026-10-26', '2026-11-09')).toBe('Oct 26 – Nov 9');
    expect(formatSprintDates('2026-10-26', null)).toBe('Starts Oct 26');
    expect(formatSprintDates(null, '2026-11-09')).toBe('Ends Nov 9');
    expect(formatSprintDates(null, null)).toBe('No dates set');
  });
});

describe('formatSprintRemaining', () => {
  const today = new Date(2026, 10, 1); // Nov 1, local time

  it('counts calendar days left or overdue', () => {
    expect(formatSprintRemaining('2026-11-04', today)).toBe('3 days left');
    expect(formatSprintRemaining('2026-11-02', today)).toBe('1 day left');
    expect(formatSprintRemaining('2026-11-01', today)).toBe('Ends today');
    expect(formatSprintRemaining('2026-10-31', today)).toBe('1 day overdue');
    expect(formatSprintRemaining(null, today)).toBeNull();
  });
});
