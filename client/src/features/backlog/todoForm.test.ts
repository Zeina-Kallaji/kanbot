import { describe, expect, it } from 'vitest';
import { makeTodo } from '../../test/fixtures';
import { formValuesToUpdate, normalizeLabels, todoFormSchema, todoToFormValues } from './todoForm';

describe('todo form', () => {
  const todo = makeTodo({ title: 'Ship it', storyPoints: 5, labels: ['ui'], dueDate: '2026-12-01', sprintId: 's1' });

  it('round-trips a todo into an update request', () => {
    const values = todoToFormValues(todo);
    expect(values).toMatchObject({ storyPoints: '5', dueDate: '2026-12-01', sprintId: 's1' });
    expect(formValuesToUpdate(values)).toMatchObject({
      title: 'Ship it',
      storyPoints: 5,
      labels: ['ui'],
      dueDate: '2026-12-01',
      sprintId: 's1',
    });
  });

  it('sends null for empty points, due date and sprint', () => {
    const values = { ...todoToFormValues(todo), storyPoints: '', dueDate: '', sprintId: '' };
    expect(formValuesToUpdate(values)).toMatchObject({ storyPoints: null, dueDate: null, sprintId: null });
  });

  it('applies the server limits', () => {
    const valid = todoToFormValues(todo);
    const issues = (values: object) =>
      todoFormSchema.safeParse({ ...valid, ...values }).error?.issues.map((issue) => issue.path.join('.'));

    expect(issues({ title: '   ' })).toEqual(['title']);
    expect(issues({ title: 'x'.repeat(201) })).toEqual(['title']);
    expect(issues({ labels: Array.from({ length: 11 }, (_, i) => `l${i}`) })).toEqual(['labels']);
    expect(issues({ labels: ['x'.repeat(31)] })).toEqual(['labels.0']);
    expect(issues({ storyPoints: '4' })).toEqual(['storyPoints']);
    expect(issues({ dueDate: '12/01/2026' })).toEqual(['dueDate']);
  });

  it('cleans labels: trims, drops empties and case-insensitive duplicates', () => {
    expect(normalizeLabels([' UI ', 'ui', '', 'Backend'])).toEqual(['UI', 'Backend']);
  });
});
