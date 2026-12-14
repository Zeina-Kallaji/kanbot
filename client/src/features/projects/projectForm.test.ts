import { describe, expect, it } from 'vitest';
import { projectFormSchema, toProjectRequest } from './projectForm';

describe('project form', () => {
  it('uppercases the key and sends it only when set', () => {
    const withKey = projectFormSchema.parse({ name: ' Kanbot ', key: 'kan', description: '' });
    expect(toProjectRequest(withKey)).toEqual({ name: 'Kanbot', key: 'KAN', description: '' });

    const withoutKey = projectFormSchema.parse({ name: 'Kanbot', key: '', description: '' });
    expect(toProjectRequest(withoutKey)).toEqual({ name: 'Kanbot', description: '' });
  });

  it('rejects a missing name and a key that is not 2–6 letters', () => {
    const issues = (values: object) =>
      projectFormSchema
        .safeParse({ name: 'Kanbot', key: '', description: '', ...values })
        .error?.issues.map((issue) => issue.path[0]);

    expect(issues({ name: '  ' })).toEqual(['name']);
    expect(issues({ key: 'K' })).toEqual(['key']);
    expect(issues({ key: 'KAN1' })).toEqual(['key']);
    expect(issues({ key: 'ABCDEFG' })).toEqual(['key']);
  });
});
