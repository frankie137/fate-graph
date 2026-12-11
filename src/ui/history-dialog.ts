import { LINE_POSITION_NAMES, hexagramByNumber } from '../domain/hexagrams.ts';
import {
  addCastHistoryEntry,
  clearCastHistory,
  loadCastHistory,
  removeCastHistoryEntry,
  type CastHistoryEntry,
} from '../domain/history.ts';
import {
  MEIHUA_MODE_LABELS,
  MEIHUA_MODE_TITLES,
  resolveMeihuaReading,
} from '../domain/meihua.ts';
import { CAST_METHOD_LABELS, formatCastTime } from './casting.ts';
import { h } from './dom.ts';
import { createLineStack } from './figure.ts';

export interface HistoryDialogCallbacks {
  onSelect(entry: CastHistoryEntry): void;
  onStartCast(): void;
}

export class HistoryDialog {
  private readonly openButton: HTMLButtonElement;
  private readonly dialog: HTMLDialogElement;
  private readonly body: HTMLElement;
  private readonly callbacks: HistoryDialogCallbacks;
  private entries: CastHistoryEntry[] = [];
  private filterQuery = '';
  private confirmingClear = false;

  constructor(
    openButton: HTMLButtonElement,
    dialog: HTMLDialogElement,
    callbacks: HistoryDialogCallbacks,
  ) {
    this.openButton = openButton;
    this.dialog = dialog;
    this.body = dialog.querySelector<HTMLElement>('#history-body')!;
    this.callbacks = callbacks;

    this.entries = loadCastHistory();
    this.syncButton();

    this.openButton.addEventListener('click', () => this.open());
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) {
        this.dialog.close();
      }
    });
    this.dialog.addEventListener('close', () => {
      this.confirmingClear = false;
    });
    window.addEventListener('storage', () => {
      this.entries = loadCastHistory();
      this.syncButton();
      if (this.dialog.open) {
        this.render();
      }
    });
  }

  record(entry: CastHistoryEntry): void {
    this.entries = addCastHistoryEntry(entry);
    this.syncButton();
  }

  open(): void {
    if (this.dialog.open) return;
    this.entries = loadCastHistory();
    this.filterQuery = '';
    this.confirmingClear = false;
    this.syncButton();
    this.render();
    this.dialog.showModal();
  }

  private syncButton(): void {
    if (this.entries.length > 0) {
      this.openButton.replaceChildren(
        document.createTextNode('历史'),
        h('span', { class: 'button-count', text: String(this.entries.length) }),
      );
    } else {
      this.openButton.textContent = '历史';
    }
  }

  private filteredEntries(): CastHistoryEntry[] {
    const query = this.filterQuery.trim().toLowerCase();
    if (!query) return this.entries;
    return this.entries.filter((entry) => {
      const hexagram = hexagramByNumber(entry.hexagramNumber);
      const meihua = entry.meihua ? resolveMeihuaReading(entry.meihua) : null;
      const haystack = [
        entry.question,
        CAST_METHOD_LABELS[entry.method],
        meihua ? MEIHUA_MODE_TITLES[meihua.mode] : '',
        hexagram.name,
        hexagram.fullName,
        meihua?.changed.name ?? '',
        meihua?.changed.fullName ?? '',
        meihua?.snapshot.inputSummary ?? '',
        meihua?.snapshot.lunar.label ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  private render(): void {
    if (this.entries.length === 0) {
      this.body.replaceChildren(
        h('div', { class: 'history-empty' }, [
          h('p', { text: '还没有占问记录。' }),
          h('p', {
            class: 'hint',
            text: '每次起卦的问题、时间与卦象都会自动保存在本地浏览器中，方便日后回看复盘。',
          }),
          h('button', {
            class: 'pill-button cast-button',
            text: '现在起卦',
            attrs: { type: 'button' },
            on: {
              click: () => {
                this.dialog.close();
                this.callbacks.onStartCast();
              },
            },
          }),
        ]),
      );
      return;
    }

    const filterInput = h('input', {
      class: 'history-filter',
      attrs: {
        type: 'search',
        placeholder: '按所问之事或卦名筛选……',
        value: this.filterQuery,
        'aria-label': '筛选占问历史',
      },
      on: {
        input: (event) => {
          this.filterQuery = (event.target as HTMLInputElement).value;
          this.confirmingClear = false;
          this.renderList(listContainer);
          this.syncClearButton(clearButton);
        },
      },
    });

    const clearButton = h('button', {
      class: 'history-clear-button',
      attrs: { type: 'button' },
      on: {
        click: () => {
          if (!this.confirmingClear) {
            this.confirmingClear = true;
            this.syncClearButton(clearButton);
            return;
          }
          clearCastHistory();
          this.entries = [];
          this.filterQuery = '';
          this.confirmingClear = false;
          this.syncButton();
          this.render();
        },
      },
    });
    this.syncClearButton(clearButton);

    const listContainer = h('div', { class: 'history-list-wrap' });
    this.renderList(listContainer);

    this.body.replaceChildren(
      h('div', { class: 'history-controls' }, [
        h('span', { class: 'hint history-count', text: `共 ${this.entries.length} 条记录，仅保存在本机` }),
        clearButton,
      ]),
      ...(this.entries.length >= 3 ? [filterInput] : []),
      listContainer,
    );
  }

  private syncClearButton(button: HTMLButtonElement): void {
    button.textContent = this.confirmingClear ? '确认清空全部？' : '清空记录';
    button.classList.toggle('is-confirming', this.confirmingClear);
  }

  private renderList(container: HTMLElement): void {
    const items = this.filteredEntries();
    if (items.length === 0) {
      container.replaceChildren(
        h('p', { class: 'hint history-no-match', text: '没有找到匹配的占问记录。' }),
      );
      return;
    }

    container.replaceChildren(
      h(
        'ul',
        { class: 'history-list' },
        items.map((entry) => this.renderItem(entry)),
      ),
    );
  }

  private renderItem(entry: CastHistoryEntry): HTMLElement {
    const base = hexagramByNumber(entry.hexagramNumber);
    const meihua = entry.method === 'meihua' && entry.meihua ? resolveMeihuaReading(entry.meihua) : null;
    const summaryText = meihua
      ? `${base.fullName} · ${LINE_POSITION_NAMES[meihua.snapshot.movingLine - 1]}动 → ${meihua.changed.fullName}`
      : `第 ${base.number} 卦 · ${base.fullName}`;

    return h('li', { class: 'history-item' }, [
      h(
        'button',
        {
          class: 'history-item-main',
          attrs: { type: 'button' },
          on: {
            click: () => {
              this.dialog.close();
              this.callbacks.onSelect(entry);
            },
          },
        },
        [
          createLineStack(base, meihua?.snapshot.movingLine),
          h('div', { class: 'history-item-content' }, [
            h('p', { class: 'history-question', text: entry.question }),
            h('div', { class: 'history-meta' }, [
              h('span', {
                class: `history-method is-${entry.method}`,
                text: meihua
                  ? `梅花 · ${MEIHUA_MODE_LABELS[meihua.mode]}`
                  : CAST_METHOD_LABELS[entry.method],
              }),
              h('span', { class: 'history-hexagram', text: summaryText }),
              meihua
                ? h('span', {
                    class: `meihua-verdict is-${meihua.changedRelation.kind}`,
                    text: `${meihua.changedRelation.label} · ${meihua.changedRelation.verdict}`,
                  })
                : null,
            ]),
            h('p', {
              class: 'history-time',
              text: meihua
                ? `${formatCastTime(entry.castAt)} · ${meihua.snapshot.inputSummary ?? meihua.snapshot.lunar.label}`
                : formatCastTime(entry.castAt),
            }),
          ]),
        ],
      ),
      h('button', {
        class: 'icon-button history-delete',
        text: '×',
        attrs: { type: 'button', 'aria-label': '删除这条记录', title: '删除这条记录' },
        on: {
          click: () => {
            this.entries = removeCastHistoryEntry(entry.id);
            this.confirmingClear = false;
            this.syncButton();
            this.render();
          },
        },
      }),
    ]);
  }
}
