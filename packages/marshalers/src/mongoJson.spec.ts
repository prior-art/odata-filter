import { toMongoJson } from './index';
import type { Node } from '@odata-filter/core';
import { describe, expect, test } from 'vitest';

describe('mongoJson', () => {
  test('it transforms an AST node into a JSON object', () => {
    // odata string: "country eq 'US' and user/age gte 21 or not (name in ('Hello', 'World') and grade lt 9 or state ne 'GA')"
    const astStub: Node = {
      type: 'logical_operator',
      value: 'and',
      left: {
        type: 'comparison_operator',
        value: 'eq',
        left: { type: 'field', value: 'country' },
        right: { type: 'string_value', value: 'US' },
      },
      right: {
        type: 'logical_operator',
        value: 'or',
        left: {
          type: 'comparison_operator',
          value: 'gte',
          left: { type: 'field', value: 'user/age' },
          right: { type: 'number_value', value: 21 },
        },
        right: {
          type: 'unary_operator',
          value: 'not',
          left: {
            type: 'logical_operator',
            value: 'and',
            left: {
              type: 'comparison_operator',
              value: 'in',
              left: { type: 'field', value: 'name' },
              right: { type: 'array', value: ['Hello', 'World'] },
            },
            right: {
              type: 'logical_operator',
              value: 'or',
              left: {
                type: 'comparison_operator',
                value: 'lt',
                left: { type: 'field', value: 'grade' },
                right: { type: 'number_value', value: 9 },
              },
              right: {
                type: 'comparison_operator',
                value: 'ne',
                left: { type: 'field', value: 'state' },
                right: { type: 'string_value', value: 'GA' },
              },
            },
          },
        },
      },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({
      country: 'US',
      $or: [
        { 'user/age': { $gte: 21 } },
        {
          $not: {
            name: ['Hello', 'World'],
            $or: [{ grade: { $lt: 9 } }, { state: { $ne: 'GA' } }],
          },
        },
      ],
    });
  });

  test('it returns the given query parameters if no AST node is given', () => {
    const result = toMongoJson(undefined, { query: 'parameters' });
    expect(result).toEqual({ query: 'parameters' });
  });

  test('it returns the given query parameters if AST node is not a logical, comparison, or unary operator type', () => {
    const astStub: Node = {
      type: 'field',
      value: 'and',
    } as Node;
    const result = toMongoJson(astStub, { query: 'parameters' });
    expect(result).toEqual({ query: 'parameters' });
  });

  test('it only accepts the first occurrence of a field and ignores duplicate occurrences of a field', () => {
    const astStub: Node = {
      type: 'logical_operator',
      value: 'and',
      left: {
        type: 'comparison_operator',
        value: 'eq',
        left: { type: 'field', value: 'country' },
        right: { type: 'string_value', value: 'US' },
      },
      right: {
        type: 'comparison_operator',
        value: 'eq',
        left: { type: 'field', value: 'country' },
        right: { type: 'string_value', value: 'UK' },
      },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ country: 'US' });
  });

  test('it does not assess a comparison operator if the "field" value is empty', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'eq',
      left: { type: 'field', value: null },
      right: { type: 'string_value', value: 'US' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({});
  });

  test('it does not assess a comparison operator if the left node is missing', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'eq',
      right: { type: 'string_value', value: 'US' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({});
  });

  test('it does not assess a trim operator if the inner field is missing', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'eq',
      left: {
        type: 'unary_function',
        value: 'trim',
      },
      right: { type: 'string_value', value: 'US' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({});
  });

  test('it formats contains operator as an unanchored $regex', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'contains',
      left: { type: 'field', value: 'name' },
      right: { type: 'string_value', value: 'Smith' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: 'Smith' } });
  });

  test('it escapes regex metacharacters in the contains operator value', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'contains',
      left: { type: 'field', value: 'name' },
      right: { type: 'string_value', value: 'a.b*c' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: 'a\\.b\\*c' } });
  });

  test('it coerces a non-string value to a string for the contains operator', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'contains',
      left: { type: 'field', value: 'code' },
      right: { type: 'number_value', value: 42 },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ code: { $regex: '42' } });
  });

  test('it coerces a missing value to an empty string for the contains operator', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'contains',
      left: { type: 'field', value: 'name' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: '' } });
  });

  test('it formats startswith operator as an anchored $regex', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'startswith',
      left: { type: 'field', value: 'name' },
      right: { type: 'string_value', value: 'Smith' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: '^Smith' } });
  });

  test('it escapes regex metacharacters in the startswith operator value', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'startswith',
      left: { type: 'field', value: 'name' },
      right: { type: 'string_value', value: 'a.b*c' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: '^a\\.b\\*c' } });
  });

  test('it coerces a non-string value to a string for the startswith operator', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'startswith',
      left: { type: 'field', value: 'code' },
      right: { type: 'number_value', value: 42 },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ code: { $regex: '^42' } });
  });

  test('it coerces a missing value to an empty string for the startswith operator', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'startswith',
      left: { type: 'field', value: 'name' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: '^' } });
  });

  test('it formats endswith operator as a suffix-anchored $regex', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'endswith',
      left: { type: 'field', value: 'name' },
      right: { type: 'string_value', value: 'Smith' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: 'Smith$' } });
  });

  test('it escapes regex metacharacters in the endswith operator value', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'endswith',
      left: { type: 'field', value: 'name' },
      right: { type: 'string_value', value: 'a.b*c' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: 'a\\.b\\*c$' } });
  });

  test('it coerces a missing value to an empty string for the endswith operator', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'endswith',
      left: { type: 'field', value: 'name' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({ name: { $regex: '$' } });
  });

  test('it does not assess a comparison operator if the "left" or "right" field is missing', () => {
    let astStub: Node = {
      type: 'comparison_operator',
      value: 'eq',
      right: { type: 'string_value', value: 'US' },
    } as Node;
    let result = toMongoJson(astStub);
    expect(result).toEqual({});

    astStub = {
      type: 'comparison_operator',
      value: 'eq',
      left: { type: 'string_value', value: 'US' },
    } as Node;
    result = toMongoJson(astStub);
    expect(result).toEqual({});
  });

  test('it formats a trim eq operator using $expr with $trim', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'eq',
      left: {
        type: 'unary_function',
        value: 'trim',
        left: { type: 'field', value: 'CompanyName' },
      },
      right: { type: 'string_value', value: 'Alfreds Futterkiste' },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({
      $expr: { $eq: [{ $trim: { input: '$CompanyName' } }, 'Alfreds Futterkiste'] },
    });
  });

  test('it formats a trim gt operator using $expr with $trim', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'gt',
      left: {
        type: 'unary_function',
        value: 'trim',
        left: { type: 'field', value: 'code' },
      },
      right: { type: 'number_value', value: 42 },
    } as Node;

    const result = toMongoJson(astStub);
    expect(result).toEqual({
      $expr: { $gt: [{ $trim: { input: '$code' } }, 42] },
    });
  });

  test('it ignores a duplicate trim $expr entry', () => {
    const astStub: Node = {
      type: 'comparison_operator',
      value: 'eq',
      left: {
        type: 'unary_function',
        value: 'trim',
        left: { type: 'field', value: 'CompanyName' },
      },
      right: { type: 'string_value', value: 'second' },
    } as Node;

    const existing = { $expr: { $eq: [{ $trim: { input: '$CompanyName' } }, 'first'] } };
    const result = toMongoJson(astStub, existing);
    expect(result).toEqual({ $expr: { $eq: [{ $trim: { input: '$CompanyName' } }, 'first'] } });
  });
});
