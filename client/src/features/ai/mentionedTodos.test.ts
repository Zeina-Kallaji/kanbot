import { describe, expect, it } from 'vitest';
import { makeTodo } from '../../test/fixtures';
import { mentionedTodos } from './mentionedTodos';

const todos = [1, 2, 3, 4].map((number) => makeTodo({ id: `t${number}`, key: `KAN-${number}` }));

describe('mentionedTodos', () => {
  it('finds each mentioned todo once, in the order of the message', () => {
    const found = mentionedTodos('Start with **KAN-3**, then KAN-1. KAN-3 is urgent.', todos);
    expect(found.map((todo) => todo.key)).toEqual(['KAN-3', 'KAN-1']);
  });

  it('ignores unknown keys and partial matches', () => {
    expect(mentionedTodos('KAN-99, UTF-8 and KAN-12', todos)).toEqual([]);
  });

  it('shows no cards when the message lists many todos', () => {
    expect(mentionedTodos('KAN-1, KAN-2, KAN-3, KAN-4', todos)).toEqual([]);
  });
});
