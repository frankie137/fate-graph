import { LINE_COUNT, LINE_POSITION_NAMES, hexagramByCode, type Hexagram } from '../domain/hexagrams.ts';
import { h } from './dom.ts';

export interface CastReading {
  castAt: number;
  /** Older history entries only contain the time. */
  question?: string;
}

export function formatCastTime(startedAt: number): string {
  return new Date(startedAt).toLocaleString('zh-CN', { hour12: false });
}

export function bindCasting(
  button: HTMLButtonElement,
  dialog: HTMLDialogElement,
  onComplete: (hexagram: Hexagram, reading: CastReading) => void,
): void {
  const form = dialog.querySelector<HTMLFormElement>('#cast-form')!;
  const input = form.querySelector('textarea')!;
  const confirm = form.querySelector('button')!;
  const reveal = dialog.querySelector<HTMLElement>('#cast-reveal')!;
  const lines = dialog.querySelector<HTMLElement>('#cast-lines')!;
  const progress = dialog.querySelector<HTMLElement>('#cast-progress')!;
  const time = dialog.querySelector<HTMLElement>('#cast-time')!;
  let timer: number | undefined;

  dialog.addEventListener('close', () => {
    if (!dialog.open) window.clearTimeout(timer);
  });

  button.addEventListener('click', () => {
    if (dialog.open) return;
    window.clearTimeout(timer);
    form.reset();
    confirm.disabled = true;
    form.hidden = false;
    reveal.hidden = true;
    dialog.showModal();
  });

  input.addEventListener('input', () => {
    confirm.disabled = !input.value.trim();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!dialog.open || form.hidden || !question) return;
    const reading = { castAt: Date.now(), question };
    form.hidden = true;
    reveal.hidden = false;
    dialog.querySelector<HTMLButtonElement>('.dialog-header button')!.focus();
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : 410;
    const rows = LINE_POSITION_NAMES.map((name) =>
      h('div', { class: 'cast-row' }, [
        h('span', { text: name }),
        h('span', { class: 'line' }),
        h('span', { class: 'cast-value', text: '待投' }),
      ]),
    );
    lines.replaceChildren(...rows);
    time.textContent = `起卦于 ${formatCastTime(reading.castAt)}`;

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
        timer = window.setTimeout(() => {
          if (!dialog.open) return;
          dialog.close();
          onComplete(hexagram, reading);
        }, 650);
      }
    }
    toss();
  });
}
