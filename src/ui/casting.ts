import {
  LINE_COUNT,
  LINE_POSITION_NAMES,
  hexagramByCode,
  type Hexagram,
  type TrigramKey,
} from '../domain/hexagrams.ts';
import {
  createReadingId,
  type CastHistoryEntry,
  type CastMethod,
} from '../domain/history.ts';
import {
  MEIHUA_DIRECTION_OPTIONS,
  MEIHUA_MODES,
  MEIHUA_MODE_TITLES,
  MEIHUA_OBJECT_OPTIONS,
  castMeihuaByCount,
  castMeihuaByDirection,
  castMeihuaByNumbers,
  castMeihuaByText,
  castMeihuaByTime,
  countMeaningfulChars,
  type DirectionKey,
  type MeihuaMode,
  type MeihuaReading,
} from '../domain/meihua.ts';
import { h } from './dom.ts';

export type { CastHistoryEntry, CastMethod, CastReading } from '../domain/history.ts';

const METHOD_STORAGE_KEY = 'fate-graph-cast-method';
const MEIHUA_MODE_STORAGE_KEY = 'fate-graph-meihua-mode';

const LIUYAO_HINT = '随机投掷六次，自下而上依次定出六爻。';

const MEIHUA_MODE_HINTS: Record<MeihuaMode, string> = {
  time: '按起卦时刻的农历年月日时取数，定出本卦、互卦、变卦与体用生克。',
  number: '任意报两数或三数（也可填入两字笔画数），按先天八卦取余定卦。',
  count: '以所见物数或所闻声数为上卦、当前时辰为下卦，合数取动爻。',
  text: '去标点后按前轻后重平分字数作上下卦，总字数加时辰定动爻。',
  direction: '端法后天起卦：所见物象为上卦、所在方位为下卦，合时辰定动爻。',
};

export const CAST_METHOD_LABELS: Record<CastMethod, string> = {
  liuyao: '六爻起卦',
  meihua: '梅花易数',
};

export function formatCastTime(startedAt: number): string {
  return new Date(startedAt).toLocaleString('zh-CN', { hour12: false });
}

function loadSavedMethod(): CastMethod {
  try {
    return window.localStorage.getItem(METHOD_STORAGE_KEY) === 'meihua' ? 'meihua' : 'liuyao';
  } catch {
    return 'liuyao';
  }
}

function saveMethod(method: CastMethod): void {
  try {
    window.localStorage.setItem(METHOD_STORAGE_KEY, method);
  } catch {
    // Ignore storage errors in private browsing.
  }
}

function loadSavedMeihuaMode(): MeihuaMode {
  try {
    const saved = window.localStorage.getItem(MEIHUA_MODE_STORAGE_KEY);
    return MEIHUA_MODES.includes(saved as MeihuaMode) ? (saved as MeihuaMode) : 'time';
  } catch {
    return 'time';
  }
}

function saveMeihuaMode(mode: MeihuaMode): void {
  try {
    window.localStorage.setItem(MEIHUA_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors in private browsing.
  }
}

function parsePositiveInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) && value >= 1 ? value : null;
}

export interface CastController {
  open(): void;
}

export function bindCasting(
  button: HTMLButtonElement,
  dialog: HTMLDialogElement,
  onComplete: (hexagram: Hexagram, reading: CastHistoryEntry) => void,
): CastController {
  const form = dialog.querySelector<HTMLFormElement>('#cast-form')!;
  const input = form.querySelector<HTMLTextAreaElement>('#cast-question')!;
  const confirm = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const methodButtons = Array.from(form.querySelectorAll<HTMLButtonElement>('.cast-method-option'));
  const meihuaModeGroup = form.querySelector<HTMLElement>('#meihua-mode-group')!;
  const meihuaModeButtons = Array.from(
    form.querySelectorAll<HTMLButtonElement>('.meihua-mode-option'),
  );
  const methodHint = form.querySelector<HTMLElement>('#cast-method-hint')!;

  const numberFields = form.querySelector<HTMLElement>('#meihua-fields-number')!;
  const countFields = form.querySelector<HTMLElement>('#meihua-fields-count')!;
  const textFields = form.querySelector<HTMLElement>('#meihua-fields-text')!;
  const directionFields = form.querySelector<HTMLElement>('#meihua-fields-direction')!;

  const num1Input = form.querySelector<HTMLInputElement>('#meihua-num-1')!;
  const num2Input = form.querySelector<HTMLInputElement>('#meihua-num-2')!;
  const num3Input = form.querySelector<HTMLInputElement>('#meihua-num-3')!;
  const countInput = form.querySelector<HTMLInputElement>('#meihua-count')!;
  const countNoteInput = form.querySelector<HTMLInputElement>('#meihua-count-note')!;
  const textInput = form.querySelector<HTMLInputElement>('#meihua-text')!;
  const textCountHint = form.querySelector<HTMLElement>('#meihua-text-count')!;
  const useQuestionBtn = form.querySelector<HTMLButtonElement>('#meihua-use-question')!;
  const objectSelect = form.querySelector<HTMLSelectElement>('#meihua-object')!;
  const directionSelect = form.querySelector<HTMLSelectElement>('#meihua-direction')!;

  const reveal = dialog.querySelector<HTMLElement>('#cast-reveal')!;
  const lines = dialog.querySelector<HTMLElement>('#cast-lines')!;
  const progress = dialog.querySelector<HTMLElement>('#cast-progress')!;
  const time = dialog.querySelector<HTMLElement>('#cast-time')!;
  const lunar = dialog.querySelector<HTMLElement>('#cast-lunar')!;

  objectSelect.replaceChildren(
    ...MEIHUA_OBJECT_OPTIONS.map((opt) =>
      h('option', { text: opt.label, attrs: { value: opt.trigram } }),
    ),
  );
  directionSelect.replaceChildren(
    ...MEIHUA_DIRECTION_OPTIONS.map((opt) =>
      h('option', { text: opt.label, attrs: { value: opt.key } }),
    ),
  );

  let timer: number | undefined;
  let method: CastMethod = loadSavedMethod();
  let meihuaMode: MeihuaMode = loadSavedMeihuaMode();

  function syncTextCount(): void {
    const total = countMeaningfulChars(textInput.value);
    if (total === 0) {
      textCountHint.textContent = '自动去除标点与空格后统计字数。';
    } else if (total === 1) {
      textCountHint.textContent = '当前 1 字，请至少输入 2 个有效字。';
    } else {
      const firstHalf = Math.floor(total / 2);
      const secondHalf = total - firstHalf;
      textCountHint.textContent = `共 ${total} 字：前 ${firstHalf} 字作上卦，后 ${secondHalf} 字作下卦。`;
    }
  }

  function isReadyToSubmit(): boolean {
    if (!input.value.trim()) return false;
    if (method !== 'meihua') return true;
    switch (meihuaMode) {
      case 'time':
      case 'direction':
        return true;
      case 'number': {
        const n1 = parsePositiveInt(num1Input.value);
        const n2 = parsePositiveInt(num2Input.value);
        const thirdRaw = num3Input.value.trim();
        const n3Valid = thirdRaw === '' || parsePositiveInt(thirdRaw) !== null;
        return n1 !== null && n2 !== null && n3Valid;
      }
      case 'count':
        return parsePositiveInt(countInput.value) !== null;
      case 'text':
        return countMeaningfulChars(textInput.value) >= 2;
    }
  }

  function syncSubmitState(): void {
    confirm.disabled = !isReadyToSubmit();
  }

  function syncMethodUI(): void {
    for (const option of methodButtons) {
      option.setAttribute('aria-checked', String(option.dataset.method === method));
    }
    const isMeihua = method === 'meihua';
    meihuaModeGroup.hidden = !isMeihua;

    for (const option of meihuaModeButtons) {
      option.setAttribute('aria-checked', String(option.dataset.meihuaMode === meihuaMode));
    }

    numberFields.hidden = !(isMeihua && meihuaMode === 'number');
    countFields.hidden = !(isMeihua && meihuaMode === 'count');
    textFields.hidden = !(isMeihua && meihuaMode === 'text');
    directionFields.hidden = !(isMeihua && meihuaMode === 'direction');

    methodHint.textContent = isMeihua ? MEIHUA_MODE_HINTS[meihuaMode] : LIUYAO_HINT;
    syncTextCount();
    syncSubmitState();
  }

  for (const option of methodButtons) {
    option.addEventListener('click', () => {
      method = option.dataset.method === 'meihua' ? 'meihua' : 'liuyao';
      saveMethod(method);
      syncMethodUI();
    });
  }

  for (const option of meihuaModeButtons) {
    option.addEventListener('click', () => {
      const next = option.dataset.meihuaMode as MeihuaMode;
      if (!MEIHUA_MODES.includes(next)) return;
      meihuaMode = next;
      saveMeihuaMode(meihuaMode);
      syncMethodUI();
    });
  }

  useQuestionBtn.addEventListener('click', () => {
    const questionText = input.value.trim();
    if (!questionText) {
      input.focus();
      return;
    }
    textInput.value = questionText;
    syncTextCount();
    syncSubmitState();
    textInput.focus();
  });

  for (const field of [input, num1Input, num2Input, num3Input, countInput, countNoteInput, textInput]) {
    field.addEventListener('input', () => {
      if (field === textInput) syncTextCount();
      syncSubmitState();
    });
  }

  syncMethodUI();

  dialog.addEventListener('close', () => {
    if (!dialog.open) window.clearTimeout(timer);
  });

  function open(): void {
    if (dialog.open) return;
    window.clearTimeout(timer);
    form.reset();
    syncMethodUI();
    form.hidden = false;
    reveal.hidden = true;
    dialog.showModal();
    input.focus();
  }

  button.addEventListener('click', open);

  function computeMeihua(castAt: number): MeihuaReading | null {
    switch (meihuaMode) {
      case 'time':
        return castMeihuaByTime(castAt);
      case 'number': {
        const n1 = parsePositiveInt(num1Input.value);
        const n2 = parsePositiveInt(num2Input.value);
        const thirdRaw = num3Input.value.trim();
        const n3 = thirdRaw === '' ? undefined : parsePositiveInt(thirdRaw);
        if (n1 === null || n2 === null || n3 === null) return null;
        return castMeihuaByNumbers(n1, n2, castAt, n3);
      }
      case 'count': {
        const count = parsePositiveInt(countInput.value);
        if (count === null) return null;
        return castMeihuaByCount(count, castAt, countNoteInput.value);
      }
      case 'text': {
        if (countMeaningfulChars(textInput.value) < 2) return null;
        return castMeihuaByText(textInput.value, castAt);
      }
      case 'direction':
        return castMeihuaByDirection(
          objectSelect.value as TrigramKey,
          directionSelect.value as DirectionKey,
          castAt,
        );
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!dialog.open || form.hidden || !question || !isReadyToSubmit()) return;
    const castAt = Date.now();
    const selectedMethod = method;
    const meihua = selectedMethod === 'meihua' ? computeMeihua(castAt) : null;
    if (selectedMethod === 'meihua' && !meihua) return;

    form.hidden = true;
    reveal.hidden = false;
    dialog.querySelector<HTMLButtonElement>('.dialog-header button')!.focus();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rows = LINE_POSITION_NAMES.map((name) =>
      h('div', { class: 'cast-row' }, [
        h('span', { text: name }),
        h('span', { class: 'line' }),
        h('span', { class: 'cast-value', text: selectedMethod === 'meihua' ? '待定' : '待投' }),
      ]),
    );
    lines.replaceChildren(...rows);

    if (meihua) {
      const { snapshot, base, changed } = meihua;
      const modeTitle = MEIHUA_MODE_TITLES[meihua.mode];
      time.textContent = `梅花易数 · ${modeTitle} · ${formatCastTime(castAt)}`;
      lunar.hidden = false;
      const summary = snapshot.inputSummary ?? snapshot.lunar.label;
      lunar.textContent = `${summary}（上${snapshot.upperNumber}${base.upper.name} · 下${snapshot.lowerNumber}${base.lower.name} · ${LINE_POSITION_NAMES[snapshot.movingLine - 1]}动）`;

      const delay = reducedMotion ? 60 : 220;
      let index = 0;

      function revealMeihuaLine(): void {
        if (!dialog.open) return;
        const isYang = base.lines[index];
        const isMoving = index + 1 === snapshot.movingLine;
        const value = isYang ? '阳' : '阴';
        const row = rows[index];
        row.querySelector('.line')!.classList.add(isYang ? 'is-yang' : 'is-yin');
        if (isMoving) {
          row.classList.add('is-moving');
        }
        row.querySelector('.cast-value')!.textContent = isMoving ? `${value} · 动` : value;
        progress.textContent = `${LINE_POSITION_NAMES[index]} · ${isMoving ? `${value}（动爻）` : value}（${index + 1}/${LINE_COUNT}）`;
        index += 1;
        if (index < LINE_COUNT) {
          timer = window.setTimeout(revealMeihuaLine, delay);
        } else {
          progress.textContent = `得卦 · ${base.fullName} → ${changed.fullName}`;
          const reading: CastHistoryEntry = {
            id: createReadingId(castAt),
            method: 'meihua',
            castAt,
            question,
            hexagramNumber: base.number,
            meihua: snapshot,
          };
          timer = window.setTimeout(() => {
            if (!dialog.open) return;
            dialog.close();
            onComplete(base, reading);
          }, 750);
        }
      }

      revealMeihuaLine();
      return;
    }

    time.textContent = `${CAST_METHOD_LABELS[selectedMethod]} · ${formatCastTime(castAt)}`;
    lunar.hidden = true;
    lunar.textContent = '';
    const delay = reducedMotion ? 80 : 410;
    let code = 0;
    let index = 0;

    function toss(): void {
      if (!dialog.open) return;
      // Half of the 256 possible byte values have their low bit set.
      const bit = crypto.getRandomValues(new Uint8Array(1))[0] & 1;
      code |= bit << index;
      const value = bit ? '阳' : '阴';
      const row = rows[index];
      row.querySelector('.line')!.classList.add(bit ? 'is-yang' : 'is-yin');
      row.querySelector('.cast-value')!.textContent = value;
      progress.textContent = `${LINE_POSITION_NAMES[index]} · ${value}（${index + 1}/${LINE_COUNT}）`;
      index += 1;
      if (index < LINE_COUNT) {
        timer = window.setTimeout(toss, delay);
      } else {
        const hexagram = hexagramByCode(code);
        progress.textContent = `得卦 · ${hexagram.fullName}`;
        const reading: CastHistoryEntry = {
          id: createReadingId(castAt),
          method: 'liuyao',
          castAt,
          question,
          hexagramNumber: hexagram.number,
        };
        timer = window.setTimeout(() => {
          if (!dialog.open) return;
          dialog.close();
          onComplete(hexagram, reading);
        }, 650);
      }
    }

    toss();
  });

  return { open };
}
