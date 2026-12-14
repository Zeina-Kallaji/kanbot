import { describe, expect, it } from 'vitest';
import { makeSprint } from '../../test/fixtures';
import {
  sprintFormDefaults,
  sprintFormSchema,
  toCreateSprintRequest,
  toUpdateSprintRequest,
} from './sprintForm';

describe('sprint form', () => {
  it('proposes today and two weeks for a new start', () => {
    expect(sprintFormDefaults('start', makeSprint(), '2026-12-30')).toMatchObject({
      startDate: '2026-12-30',
      endDate: '2027-01-13',
    });
  });

  it('keeps the sprint dates when editing', () => {
    const sprint = makeSprint({ name: 'Sprint 2', startDate: '2026-01-01', endDate: null });
    expect(sprintFormDefaults('edit', sprint)).toEqual({ name: 'Sprint 2', goal: '', startDate: '2026-01-01', endDate: '' });
  });

  it('rejects an end date before the start date, under the end date', () => {
    const result = sprintFormSchema('create').safeParse({
      name: '',
      goal: '',
      startDate: '2026-02-10',
      endDate: '2026-02-01',
    });
    expect(result.error?.issues).toMatchObject([{ path: ['endDate'], message: 'End date must be on or after the start date.' }]);
  });

  it('requires a name only when editing, and both dates only when starting', () => {
    const empty = { name: '', goal: '', startDate: '', endDate: '' };
    expect(sprintFormSchema('create').safeParse(empty).success).toBe(true);
    expect(sprintFormSchema('edit').safeParse(empty).error?.issues.map((issue) => issue.path[0])).toEqual(['name']);
    expect(sprintFormSchema('start').safeParse(empty).error?.issues.map((issue) => issue.path[0])).toEqual([
      'startDate',
      'endDate',
    ]);
  });

  it('leaves out an empty name on create so the next "Sprint N" is used', () => {
    const values = { name: '  ', goal: ' Ship ', startDate: '', endDate: '' };
    expect(toCreateSprintRequest(values)).toEqual({ goal: 'Ship', startDate: null, endDate: null });
    expect(toUpdateSprintRequest({ ...values, name: ' Launch ' })).toMatchObject({ name: 'Launch' });
  });
});
