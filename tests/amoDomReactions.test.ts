import { describe, expect, it } from 'vitest';

import type { AmoMarkup, MessageSelectors } from '@core/amoDom.types';
import { legacyMarkup } from '@core/amoDomLegacy';
import legacySource from '@core/amoDomLegacy.ts?raw';
import { stableMarkup } from '@core/amoDomStable';
import stableSource from '@core/amoDomStable.ts?raw';
import { messageCss } from '@core/amoDomStyle';
import styleSource from '@core/amoDomStyle.ts?raw';
import { workerMarkup } from '@core/amoDomWorker';
import workerSource from '@core/amoDomWorker.ts?raw';

import { tailwindConfig } from '../tailwind.config';

const { colors } = tailwindConfig.theme;

const MARKUPS: [string, AmoMarkup][] = [
  ['стабильная', stableMarkup],
  ['прежняя', legacyMarkup],
  ['Worker-версия', workerMarkup],
];

const TOKEN_MARKUPS = MARKUPS.slice(0, 2);

/**
 * Правило листа.
 */
type Rule = {
  /**
   * Селектор (последняя строка списка селекторов).
   */
  selector: string;

  /**
   * Тело правила.
   */
  body: string;
};

/**
 * Правила листа: селектор (последняя строка списка селекторов) и тело.
 */
const rulesOf = (css: string): Rule[] => {
  return Array.from(css.matchAll(/^(.+?) \{\n([\s\S]*?)\n\}$/gm), (match) => {
    return { selector: match[1] || '', body: match[2] || '' };
  });
};

/**
 * Тела всех правил листа с точным селектором.
 */
const bodiesOf = (css: string, selector: string) => {
  return rulesOf(css).reduce<string[]>((acc, rule) => {
    if (rule.selector === selector) {
      acc.push(rule.body);
    }

    return acc;
  }, []);
};

/**
 * Лист стиля одной разметки.
 */
const cssOf = ({ message }: AmoMarkup) => {
  return messageCss(message);
};

describe('messageCss: подвал с реакциями', () => {
  describe.each(MARKUPS)('%s', (_name, markup) => {
    const { reactions } = markup.message;
    const css = cssOf(markup);

    it('прижимает картинку исходящего к краю ряда', () => {
      expect(bodiesOf(css, reactions.outgoingMedia)).toEqual([
        '  justify-content: flex-end;',
      ]);
    });

    it('держит ширину контейнера GIF по картинке, подвал её не растягивает', () => {
      expect(bodiesOf(css, reactions.gifBox)).toEqual(['  width: fit-content;']);
    });

    it('даёт времени плашку: поля, скругление, размытие фона', () => {
      const [base] = bodiesOf(css, reactions.time);

      expect(base).toContain('padding: 2px 6px;');
      expect(base).toContain(
        `border-radius: ${tailwindConfig.theme.extend.borderRadius.lgx};`
      );
      expect(base).toContain('backdrop-filter: blur(4px);');
    });

    it('читает поле reactions: подмена селекторов меняет лист', () => {
      const probe: MessageSelectors = {
        ...markup.message,
        reactions: {
          ...reactions,
          time: '.probe-time',
          outgoingMedia: '.probe-media',
          gifBox: '.probe-gif',
          glide: '.probe-glide',
          mediaStill: '.probe-still',
          foot: '.probe-foot',
        },
      };
      const probed = messageCss(probe);

      expect(bodiesOf(probed, '.probe-media')).toHaveLength(1);
      expect(bodiesOf(probed, '.probe-gif')).toEqual(['  width: fit-content;']);
      expect(bodiesOf(probed, '.probe-time').length).toBeGreaterThan(1);
      expect(bodiesOf(probed, '.probe-glide')).toEqual(['  display: none;']);
      expect(bodiesOf(probed, '.probe-still')).toEqual(['  transform: none !important;']);
      expect(bodiesOf(probed, '.probe-foot')).toEqual(['  background: none !important;']);
    });

    it('без foot правило фона обёртки чипа не пишется', () => {
      const probe: MessageSelectors = {
        ...markup.message,
        reactions: { ...reactions, foot: null },
      };

      expect(messageCss(probe)).not.toMatch(/null|undefined/);
      expect(rulesOf(messageCss(probe)).length).toBe(
        rulesOf(css).length - (reactions.foot ? 1 : 0)
      );
    });

    it('без mediaStill правило сдвига не пишется', () => {
      const probe: MessageSelectors = {
        ...markup.message,
        reactions: { ...reactions, mediaStill: null },
      };

      expect(messageCss(probe)).not.toMatch(/null|undefined/);
      expect(rulesOf(messageCss(probe)).length).toBe(
        rulesOf(css).length - (reactions.mediaStill ? 1 : 0)
      );
    });

    it('без слоя анимации правило скрытия не пишется', () => {
      const probe: MessageSelectors = {
        ...markup.message,
        reactions: { ...reactions, glide: null },
      };

      expect(messageCss(probe)).not.toMatch(/null|undefined/);
      expect(rulesOf(messageCss(probe)).length).toBe(
        rulesOf(css).length - (reactions.glide ? 1 : 0)
      );
    });
  });

  describe.each(TOKEN_MARKUPS)('%s: плашка по токенам', (_name, markup) => {
    const { time } = markup.message.reactions;
    const { outgoing } = markup.message;
    const css = cssOf(markup);

    const toneOf = (selector: string) => {
      return bodiesOf(css, selector).filter((body) => {
        return body.includes('background');
      });
    };

    it('светлая тема, входящее и исходящее — gray-10 55 % и white-0', () => {
      const [tone] = toneOf(time);

      expect(tone).toContain(`color-mix(in srgb, ${colors.gray[10]} 55%, transparent)`);
      expect(tone).toContain(`color: ${colors.white[0]};`);
      /**
       * Цвета исходящего равны входящему — отдельное правило не пишется.
       */
      expect(toneOf(`${outgoing}${time}`)).toEqual([]);
    });

    it('тёмная тема, входящее — black-60 и white-0', () => {
      const [tone] = toneOf(`html.dark ${time}`);

      expect(tone).toContain(`background: ${colors.black[60]};`);
      expect(tone).toContain(`color: ${colors.white[0]};`);
    });

    it('тёмная тема, исходящее — beige-80 и beige-60', () => {
      const [tone] = toneOf(`html.dark ${outgoing}${time}`);

      expect(tone).toContain(`background: ${colors.beige[80]};`);
      expect(tone).toContain(`color: ${colors.beige[60]};`);
      expect(tone).toContain(`fill: ${colors.beige[60]};`);
    });

    it('статус красится цветом плашки, переменная страницы не трогается', () => {
      expect(css).not.toContain('--amo-color-delivery');
    });
  });

  describe('Worker-версия: плашка по переменным страницы', () => {
    const { time } = workerMarkup.message.reactions;
    const css = cssOf(workerMarkup);

    it('одни цвета для обоих направлений и тем: правил исходящего и html.dark нет', () => {
      const tones = rulesOf(css).filter(({ selector, body }) => {
        return selector.endsWith(time) && body.includes('background');
      });

      expect(tones).toHaveLength(1);
      expect(tones[0]?.selector).toBe(time);
      expect(tones[0]?.body).toContain('background: var(--amo-media-plate);');
      expect(tones[0]?.body).toContain('color: var(--amo-media-plate-fg);');
    });

    it('цвет статуса — переменная плашки страницы', () => {
      const [base] = bodiesOf(css, time);

      expect(base).toContain(
        '--amo-color-delivery: var(--amo-color-media-plate-delivery);'
      );
    });

    it('скрывает только слой фона пузыря, а не копии отживших частей', () => {
      const { glide } = workerMarkup.message.reactions;

      expect(glide).toBe(`${workerMarkup.message.bubble} > .amo-glide`);
      expect(glide).not.toContain('ghost');
      expect(bodiesOf(css, glide || '')).toEqual(['  display: none;']);
    });

    it('гасит сдвиг обёртки медиа, который страница задаёт на время роста пузыря', () => {
      const { mediaStill } = workerMarkup.message.reactions;

      expect(mediaStill).toBe(`${workerMarkup.message.bubble} > [data-media-wrapper]`);
      expect(bodiesOf(css, mediaStill || '')).toEqual(['  transform: none !important;']);
    });
  });

  describe('фон обёртки чипа под цвет пузыря', () => {
    it.each([
      ['стабильная', stableMarkup, '[data-feed-reaction-chip]'],
      ['прежняя', legacyMarkup, '[class*="reaction_chip-"]'],
    ])(
      '%s: снимает фон обёртки чипа в нашем подвале, и против анимации подсветки',
      (_name, markup, chip) => {
        const { foot, time } = markup.message.reactions;
        const footer = time.replace(/ > span:last-of-type$/, '');

        expect(foot).toBe(`${footer} ${chip}`);
        expect(bodiesOf(cssOf(markup), foot || '')).toEqual([
          '  background: none !important;',
        ]);
      }
    );
  });

  describe('Worker-версия: слой .amo-glide первым ребёнком пузыря', () => {
    const GLIDE_FIRST = '.amo-glide:first-child + *';
    const { message } = workerMarkup;

    it('имя автора, шапка и панель ответа считают шапкой и ребёнка за слоем', () => {
      expect(message.author).toContain(GLIDE_FIRST);
      expect(message.headedMedia?.selector).toContain(GLIDE_FIRST);
      expect(message.replyControls).toContain(GLIDE_FIRST);
    });

    it('слой остаётся в пузыре после анимации: правила без него не теряют шапку', () => {
      expect(message.author).toContain(':first-child');
      expect(message.replyControls).toContain(':not(');
    });
  });

  describe('Worker-версия: без новых :has()', () => {
    const { time, outgoingMedia, gifBox, glide, mediaStill } =
      workerMarkup.message.reactions;

    it.each([
      ['time', time],
      ['outgoingMedia', outgoingMedia],
      ['gifBox', gifBox],
      ['glide', glide || ''],
      ['mediaStill', mediaStill || ''],
    ])('селектор %s без :has()', (_field, selector) => {
      expect(selector).not.toBe('');
      expect(selector).not.toContain(':has(');
    });

    it('правила плашки в листе тоже без :has()', () => {
      const plateRules = rulesOf(cssOf(workerMarkup)).filter(({ selector }) => {
        return selector.includes(time) || selector.includes(outgoingMedia);
      });

      expect(plateRules.length).toBeGreaterThan(0);

      for (const { selector } of plateRules) {
        expect(selector).not.toContain(':has(');
      }
    });
  });

  describe('контейнер GIF: без новых :has()', () => {
    const countHas = (selector: string) => {
      return (selector.match(/:has\(/g) || []).length;
    };

    it.each(TOKEN_MARKUPS)(
      '%s: :has() столько же, сколько у outgoingMedia (проверка нашей обёртки), стикер не исключается',
      (_name, markup) => {
        const { gifBox, outgoingMedia } = markup.message.reactions;

        expect(countHas(gifBox)).toBe(countHas(outgoingMedia));
        expect(gifBox).not.toContain('k-sticker.');
      }
    );

    it('стабильная: голая кнопка фото', () => {
      expect(stableMarkup.message.reactions.gifBox).toMatch(/> \[data-feed-photo\]$/);
    });

    it('прежняя: контейнер картинки в нашей обёртке', () => {
      expect(legacyMarkup.message.reactions.gifBox).toMatch(
        /\[class\*="photo_media_container-"\]$/
      );
    });

    it('Worker-версия: строка вида gif', () => {
      expect(workerMarkup.message.reactions.gifBox).toMatch(
        /^\[data-amo-stickers-kind="gif"\] /
      );
    });
  });

  describe('цели подвала: корень и направление', () => {
    it.each<[string, AmoMarkup, string, string]>([
      ['стабильная', stableMarkup, '[data-feed-message]', '[data-outgoing]'],
      ['прежняя', legacyMarkup, '[id^="message+"]', '[class*="is_outgoing-"]'],
      ['Worker-версия', workerMarkup, '[data-amo-stickers-kind]', '.amo-bubble-out'],
    ])(
      '%s: время от корня сообщения, исходящее — своим признаком',
      (_name, markup, root, out) => {
        const { time, outgoingMedia } = markup.message.reactions;

        /**
         * Приставка исходящего присоединяется к корню без пробела — время обязано с него начинаться.
         */
        expect(time.startsWith(root)).toBe(true);
        expect(outgoingMedia).toContain(out);
      }
    );

    it('стабильная и прежняя: время — последний span подвала после нашей обёртки медиа', () => {
      expect(stableMarkup.message.reactions.time).toContain(
        '+ [data-feed-footer] > span:last-of-type'
      );
      expect(legacyMarkup.message.reactions.time).toContain(
        ':has(img[alt*="amostk."]) + div.z-\\[25\\] > span:last-of-type'
      );
    });

    it('Worker-версия: время — последний span подвала пузыря', () => {
      expect(workerMarkup.message.reactions.time).toMatch(
        /\[data-amo-bubble\] > \[data-amo-bubble-foot\] > span:last-of-type$/
      );
    });
  });
});

describe('медиа-селектор стабильной и прежней разметки', () => {
  it.each<[string, string, string[]]>([
    [
      'стабильная',
      stableMarkup.message.image,
      [':not([data-forwarded])', ':not([data-with-text])'],
    ],
    [
      'прежняя',
      legacyMarkup.message.image,
      [':not([class*="forwarded-"])', ':not([class*="media_wrapper_with_text-"])'],
    ],
  ])(
    '%s: единственный ребёнок или первый из двух, подпись и пересылка исключены',
    (_n, image, kept) => {
      expect(image).toContain(':is(:only-child, :first-child:nth-last-child(2))');

      for (const exclusion of kept) {
        expect(image).toContain(exclusion);
      }
    }
  );

  it('Worker-версия не опирается на число детей', () => {
    expect(workerMarkup.message.image).not.toContain('nth-last-child');
  });
});

describe('цвета плашки — только токены', () => {
  it.each([
    ['amoDomStyle.ts', styleSource],
    ['amoDomStable.ts', stableSource],
    ['amoDomLegacy.ts', legacySource],
    ['amoDomWorker.ts', workerSource],
  ])('%s без hex-литералов', (_name, source) => {
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it.each(TOKEN_MARKUPS)(
    '%s: каждый hex в правилах подвала — значение токена',
    (_name, markup) => {
      const { time } = markup.message.reactions;
      const tokenValues = Object.values(colors).reduce<Set<string>>((acc, shades) => {
        for (const value of Object.values(shades)) {
          acc.add(String(value).toLowerCase());
        }

        return acc;
      }, new Set());
      const plateCss = rulesOf(cssOf(markup))
        .reduce<string[]>((acc, { selector, body }) => {
          if (selector.endsWith(time)) {
            acc.push(body);
          }

          return acc;
        }, [])
        .join('\n');
      const hexes = plateCss.match(/#[0-9a-fA-F]{3,8}\b/g) || [];

      expect(hexes.length).toBeGreaterThan(0);

      for (const hex of hexes) {
        expect(tokenValues.has(hex.toLowerCase())).toBe(true);
      }
    }
  );
});
