"use client";

import { useCallback } from 'react';

export function useLocale() {
  return { locale: undefined as string | undefined };
}

export function useMessages(
  _key: string,
  defaults: Record<string, string>,
  _labels?: Partial<Record<string, string>>,
) {
  return useCallback(
    (key: string, values?: Record<string, string | number>) => {
      let message = defaults[key] ?? key;
      if (values) {
        message = message.replace(/\{(\w+)\}/g, (_match, name) => {
          const value = values[name];
          return value !== undefined ? String(value) : `{${name}}`;
        });
      }
      return message;
    },
    [defaults],
  );
}
