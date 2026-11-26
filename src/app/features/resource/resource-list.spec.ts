import { describe, it, expect } from 'vitest';
import { columnsOf, normalize } from './resource-list';

describe('resource helpers', () => {
  it('normalizes page, array and single object', () => {
    expect(normalize({ items: [{ id: 1 }], page: 2, size: 50, total: 120 })).toEqual({ rows: [{ id: 1 }], page: 2, total: 120 });
    expect(normalize([{ id: 1 }, { id: 2 }]).total).toBe(2);
    expect(normalize({ currency: 'PHP' }).rows).toEqual([{ currency: 'PHP' }]);
  });
  it('derives primitive columns only', () => {
    expect(columnsOf([{ id: 1, name: 'a', roles: ['X'], note: null }])).toEqual(['id', 'name', 'note']);
  });
});
