import tokenHandler from './tokenHandler';
import defaultLexer from './defaultLexer';
import { TokenType } from './types';
import { describe, test, expect } from 'vitest';

describe('#tokenHandler', () => {
  test('it initializes with no tokens', () => {
    tokenHandler(defaultLexer, TokenType.SYMBOL, 'country');

    expect(defaultLexer.tokens).toEqual([
      {
        value: 'country',
        type: TokenType.SYMBOL,
        pos: 0,
      },
    ]);

    defaultLexer.tokens = [];
    defaultLexer.pos = 0;
  });

  test('it tracks token position during processing', () => {
    const lexerStub = defaultLexer;
    const typeStub = TokenType.WHITESPACE;
    const valueStub = ' ';

    tokenHandler(lexerStub, typeStub, valueStub);

    expect(lexerStub.pos).toEqual(1);
    expect(lexerStub.source).toEqual('');
  });
});
