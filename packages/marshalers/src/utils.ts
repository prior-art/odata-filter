import type { TokenValue } from '@odata-filter/core';

export const toStringValue = (value: TokenValue | null | undefined): string =>
  String(value ?? '');

export const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
