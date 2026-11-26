import { describe, expect, it } from 'vitest';

import manifest from '@extension/manifest.json';

/**
 * Адреса, на которых боевое расширение запускает оба content script-а: сайты amo и страница десктопного приложения
 * amo. Шаблон без порта в Chrome подходит к любому порту.
 */
const PRODUCTION_MATCHES = ['https://*.amo.tm/*', 'https://localhost/*'];

describe('content script-ы расширения', () => {
  it('запускаются на сайтах amo и в десктопном приложении', () => {
    expect(
      manifest.content_scripts.map((script) => {
        return script.matches;
      })
    ).toEqual([PRODUCTION_MATCHES, PRODUCTION_MATCHES]);
  });

  it('в боевом manifest нет dev-адресов: их добавляет только `pnpm watch`', () => {
    for (const script of manifest.content_scripts) {
      expect(script.matches).not.toContain('http://localhost:3000/*');
      expect(script.matches).not.toContain('http://127.0.0.1:3000/*');
    }
  });
});
