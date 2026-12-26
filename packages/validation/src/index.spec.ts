import { validate } from '.';
import { NodeType, FilterQueryParserException } from '@odata-filter/core';
import { JsonSchema } from './types';
import { ValidationException } from './exceptions';
import { describe, expect, test } from 'vitest';

const astStub = {
  type: NodeType.LOGICAL_OPERATOR,
  value: 'or',
  left: {
    type: NodeType.COMPARISON_OPERATOR,
    value: 'eq',
    left: { type: NodeType.FIELD, value: 'country' },
    right: { type: NodeType.STRING_LITERAL, value: 'US' },
  },
  right: {
    type: NodeType.COMPARISON_OPERATOR,
    value: 'gte',
    left: { type: NodeType.FIELD, value: 'age' },
    right: { type: NodeType.NUMBER_LITERAL, value: 21 },
  },
};

describe('#validate', () => {
  test('it throws an exception when field validation fails', () => {
    expect.hasAssertions();

    const jsonSchemaStub: JsonSchema = {
      country: {
        type: 'string',
      },
    };

    try {
      validate(astStub, jsonSchemaStub);
    } catch (e) {
      expect(e).toBeInstanceOf(FilterQueryParserException);
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.name).toEqual('ValidationException');
      expect(e.message).toEqual('Invalid field age');
    }
  });

  test('it throws an exception when number type validation fails', () => {
    expect.hasAssertions();

    const jsonSchemaStub: JsonSchema = {
      country: {
        type: 'string',
      },
      age: {
        type: 'integer',
      },
    };

    try {
      validate(
        {
          ...astStub,
          left: {
            ...astStub.left,
            right: {
              type: NodeType.NUMBER_LITERAL,
              value: 21,
            },
          },
        },
        jsonSchemaStub,
      );
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e).toBeInstanceOf(FilterQueryParserException);
      expect(e.message).toEqual(
        'Invalid type for field country, expected string, received number',
      );
    }
  });

  test('it throws an exception when boolean type validation fails', () => {
    expect.hasAssertions();

    const jsonSchemaStub: JsonSchema = {
      country: {
        type: 'string',
      },
      age: {
        type: 'integer',
      },
    };

    try {
      validate(
        {
          ...astStub,
          right: {
            ...astStub.right,
            right: {
              type: NodeType.BOOLEAN_LITERAL,
              value: false,
            },
          },
        },
        jsonSchemaStub,
      );
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.name).toEqual('ValidationException');
      expect(e).toBeInstanceOf(FilterQueryParserException);
      expect(e.message).toEqual(
        'Invalid type for field age, expected integer, received boolean',
      );
    }
  });

  test('it throws an exception when enum validation fails', () => {
    expect.hasAssertions();

    const jsonSchemaStub: JsonSchema = {
      country: {
        enum: ['Mexico', 'Argentina'],
      },
      age: {
        type: 'integer',
      },
    };

    try {
      validate(astStub, jsonSchemaStub);
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.name).toEqual('ValidationException');
      expect(e).toBeInstanceOf(FilterQueryParserException);
      expect(e.message).toEqual(
        'Field country value must be one of the following: Mexico,Argentina',
      );
    }
  });

  test('it throws an exception when const validation fails', () => {
    expect.hasAssertions();

    const jsonSchemaStub: JsonSchema = {
      country: {
        const: 'Mexico',
      },
      age: {
        type: 'integer',
      },
    };

    try {
      validate(astStub, jsonSchemaStub);
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.name).toEqual('ValidationException');
      expect(e).toBeInstanceOf(FilterQueryParserException);
      expect(e.message).toEqual('Field country value must equal Mexico');
    }
  });

  test('it throws an exception when array const validation fails', () => {
    expect.hasAssertions();

    const astStub = {
      type: NodeType.COMPARISON_OPERATOR,
      value: 'in',
      left: { type: NodeType.FIELD, value: 'country' },
      right: { type: NodeType.ARRAY, value: ['Mexico', 'Canada'] },
    };

    const jsonSchemaStub: JsonSchema = {
      country: {
        type: 'array',
        items: {
          const: 'US',
        },
      },
    };

    try {
      validate(astStub, jsonSchemaStub);
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.name).toEqual('ValidationException');
      expect(e).toBeInstanceOf(FilterQueryParserException);
      expect(e.message).toEqual('Field country value must equal US');
    }
  });

  test('it throws an exception when array enum validation fails', () => {
    expect.hasAssertions();

    const astStub = {
      type: NodeType.COMPARISON_OPERATOR,
      value: 'in',
      left: { type: NodeType.FIELD, value: 'country' },
      right: { type: NodeType.ARRAY, value: ['United States'] },
    };

    const jsonSchemaStub: JsonSchema = {
      country: {
        type: 'array',
        items: {
          enum: ['US', 'Canada', 'Mexico'],
        },
      },
    };

    try {
      validate(astStub, jsonSchemaStub);
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.name).toEqual('ValidationException');
      expect(e).toBeInstanceOf(FilterQueryParserException);
      expect(e.message).toEqual(
        'Field country value must equal US,Canada,Mexico',
      );
    }
  });

  test('it throws an exception when array type validation fails', () => {
    expect.hasAssertions();

    const astStub = {
      type: NodeType.COMPARISON_OPERATOR,
      value: 'in',
      left: { type: NodeType.FIELD, value: 'country' },
      right: { type: NodeType.ARRAY, value: [1, 2, 3] },
    };

    const jsonSchemaStub: JsonSchema = {
      country: {
        type: 'array',
        items: {
          type: 'string',
        },
      },
    };

    try {
      validate(astStub, jsonSchemaStub);
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.name).toEqual('ValidationException');
      expect(e).toBeInstanceOf(FilterQueryParserException);
      expect(e.message).toEqual(
        'Value 1,2,3 expected type string, received number',
      );
    }
  });

  test('it does not require array item constraints when items is missing', () => {
    const astStub = {
      type: NodeType.COMPARISON_OPERATOR,
      value: 'in',
      left: { type: NodeType.FIELD, value: 'country' },
      right: { type: NodeType.ARRAY, value: ['US'] },
    };

    expect(() =>
      validate(astStub, {
        country: {
          type: 'array',
        },
      }),
    ).not.toThrow();
  });

  test('it ignores array item constraints for scalar values', () => {
    const astStub = {
      type: NodeType.COMPARISON_OPERATOR,
      value: 'eq',
      left: { type: NodeType.FIELD, value: 'country' },
      right: { type: NodeType.STRING_LITERAL, value: 'US' },
    };

    expect(() =>
      validate(astStub, {
        country: {
          items: {
            enum: ['US'],
          },
        },
      }),
    ).not.toThrow();
  });

  test('it ignores array enum constraints when enum is missing', () => {
    const astStub = {
      type: NodeType.COMPARISON_OPERATOR,
      value: 'in',
      left: { type: NodeType.FIELD, value: 'country' },
      right: { type: NodeType.ARRAY, value: ['US'] },
    };

    expect(() =>
      validate(astStub, {
        country: {
          type: 'array',
          items: {
            type: 'string',
          },
        },
      }),
    ).not.toThrow();
  });

  test.each([
    [
      {
        type: NodeType.COMPARISON_OPERATOR,
        value: 'eq',
        left: { type: NodeType.FIELD, value: 'country' },
        right: { type: NodeType.ARRAY, value: ['US'] },
      },
      {
        country: {
          items: {
            enum: ['US'],
          },
        },
      },
    ],
    [
      {
        type: NodeType.COMPARISON_OPERATOR,
        value: 'eq',
        left: { type: NodeType.FIELD, value: 'country' },
        right: { type: NodeType.ARRAY, value: ['US'] },
      },
      {
        country: {
          items: {
            const: 'US',
          },
        },
      },
    ],
    [
      {
        type: NodeType.COMPARISON_OPERATOR,
        value: 'eq',
        left: { type: NodeType.FIELD, value: 'country' },
        right: { type: NodeType.STRING_LITERAL, value: 'US' },
      },
      {
        country: {
          const: 'US',
        },
      },
    ],
    [
      {
        type: NodeType.COMPARISON_OPERATOR,
        value: 'eq',
        left: { type: NodeType.FIELD, value: 'country' },
        right: { type: NodeType.STRING_LITERAL, value: 'US' },
      },
      {
        country: {
          items: {
            const: 'US',
          },
        },
      } as JsonSchema,
    ],
    [
      {
        type: NodeType.COMPARISON_OPERATOR,
        value: 'eq',
        left: { type: NodeType.FIELD, value: 'country' },
        right: { type: NodeType.STRING_LITERAL, value: 'US' },
      },
      {
        country: {
          items: {
            enum: ['US'],
          },
        },
      } as JsonSchema,
    ],
    [
      {
        type: NodeType.COMPARISON_OPERATOR,
        value: 'in',
        left: { type: NodeType.FIELD, value: 'country' },
        right: { type: NodeType.ARRAY, value: ['US', 'Canada'] },
      },
      {
        country: {
          type: 'array',
          items: {
            type: 'string',
          },
        },
      } as JsonSchema,
    ],
    [
      {
        type: NodeType.COMPARISON_OPERATOR,
        value: 'in',
        left: { type: NodeType.FIELD, value: 'country' },
        right: { type: NodeType.ARRAY, value: ['US'] },
      },
      {
        country: {
          type: 'array',
        },
      } as JsonSchema,
    ],
  ])(
    'it does not throw an exception when validation passes',
    (astStub, jsonSchemaStub) => {
      const result = () => validate(astStub, jsonSchemaStub);

      expect(result).not.toThrow(ValidationException);
    },
  );
});

describe('#validate with trim()', () => {
  const trimAstStub = {
    type: NodeType.COMPARISON_OPERATOR,
    value: 'eq',
    left: {
      type: NodeType.UNARY_FUNCTION,
      value: 'trim',
      left: { type: NodeType.FIELD, value: 'CompanyName' },
    },
    right: { type: NodeType.STRING_LITERAL, value: 'Alfreds Futterkiste' },
  };

  test('it validates the inner field of a trim() expression', () => {
    const result = () =>
      validate(trimAstStub, { CompanyName: { type: 'string' } });

    expect(result).not.toThrow();
  });

  test('it throws when the trimmed field is not in the schema', () => {
    expect.hasAssertions();

    try {
      validate(trimAstStub, {});
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.message).toEqual('Invalid field CompanyName');
    }
  });

  test('it throws when the trimmed field has the wrong type', () => {
    expect.hasAssertions();

    try {
      validate(trimAstStub, { CompanyName: { type: 'number' } });
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.message).toEqual(
        'Invalid type for field CompanyName, expected number, received string',
      );
    }
  });
});

describe('#validate with endswith()', () => {
  const endswithAstStub = {
    type: NodeType.COMPARISON_OPERATOR,
    value: 'endswith',
    left: { type: NodeType.FIELD, value: 'email' },
    right: { type: NodeType.STRING_LITERAL, value: '@example.com' },
  };

  test('it validates endswith() expressions against string fields', () => {
    const result = () =>
      validate(endswithAstStub, { email: { type: 'string' } });

    expect(result).not.toThrow();
  });

  test('it throws when endswith() expression field type is invalid', () => {
    expect.hasAssertions();

    try {
      validate(endswithAstStub, { email: { type: 'integer' } });
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationException);
      expect(e.message).toEqual(
        'Invalid type for field email, expected integer, received string',
      );
    }
  });
});
