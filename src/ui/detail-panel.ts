import { classicOf, guideOf, niCommentaryOf, pictureOf } from '../content/index.ts';
import type { ClassicLine, GuideLine, NiCommentaryAvailable, Source, YangzhaiNote } from '../content/types.ts';
import {
  HEXAGRAM_COUNT,
  LINE_COUNT,
  LINE_POSITION_NAMES,
  changedHexagram,
  hexagramByNumber,
  nuclearHexagram,
  oppositeHexagram,
  reversedHexagram,
  type Hexagram,
} from '../domain/hexagrams.ts';
import {
  MEIHUA_MODE_TITLES,
  elementOf,
  meihuaStepsOf,
  resolveMeihuaReading,
  type BodyUseRelation,
  type MeihuaReading,
} from '../domain/meihua.ts';
import { CAST_METHOD_LABELS, formatCastTime, type CastReading } from './casting.ts';
import { h } from './dom.ts';
import { createHexagramChip, createLabelledFigure, createLineStack } from './figure.ts';

export interface DetailPanelCallbacks {
  onNavigate(hexagram: Hexagram): void;
  onClose(): void;
  onExploreRelations(hexagram: Hexagram): void;
}

type TabKey = 'meihua' | 'guide' | 'text' | 'picture' | 'ni' | 'relations';

const BASE_TABS: { key: TabKey; label: string }[] = [
  { key: 'guide', label: '入门' },
  { key: 'text', label: '原文逐爻' },
  { key: 'picture', label: '图解' },
  { key: 'ni', label: '倪师讲解' },
  { key: 'relations', label: '卦变' },
];

function section(title: string, children: (Node | null | undefined | false)[]): HTMLElement {
  return h('section', { class: 'block' }, [h('h3', { class: 'block-title', text: title }), ...children]);
}

function notice(text: string): HTMLElement {
  return h('p', { class: 'notice', text });
}

function bulletList(items: string[]): HTMLElement {
  return h(
    'ul',
    { class: 'bullets' },
    items.map((item) => h('li', { text: item })),
  );
}

function sourceList(sources: Source[]): HTMLElement {
  return h(
    'ul',
    { class: 'sources' },
    sources.map((source) =>
      h('li', {}, [
        h('a', {
          text: source.title,
          attrs: { href: source.url, target: '_blank', rel: 'noopener noreferrer' },
        }),
      ]),
    ),
  );
}

/** Shows everything about one hexagram in a side panel with tabs. */
export class DetailPanel {
  private readonly root: HTMLElement;
  private readonly callbacks: DetailPanelCallbacks;
  private reading?: CastReading;
  private meihua?: MeihuaReading;
  private activeTab: TabKey = 'guide';
  private hexagram: Hexagram | null = null;

  constructor(root: HTMLElement, callbacks: DetailPanelCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
  }

  show(hexagram: Hexagram, reading?: CastReading): void {
    this.reading = reading;
    this.meihua =
      reading?.method === 'meihua' && reading.meihua
        ? resolveMeihuaReading(reading.meihua)
        : undefined;
    if (this.meihua) {
      this.activeTab = 'meihua';
    } else if (reading) {
      this.activeTab = 'picture';
    } else if (this.activeTab === 'meihua') {
      this.activeTab = 'guide';
    }
    this.hexagram = hexagram;
    this.root.hidden = false;
    this.render();
    this.root.scrollTop = 0;
  }

  hide(): void {
    this.hexagram = null;
    this.root.hidden = true;
  }

  private render(): void {
    const hexagram = this.hexagram;
    if (!hexagram) {
      return;
    }
    const guide = guideOf(hexagram.number);
    const children = [
      this.renderHeader(hexagram),
      guide ? h('p', { class: 'summary', text: guide.summary }) : null,
      this.renderTabs(),
      h('div', { class: 'tab-body', attrs: { role: 'tabpanel' } }, [this.renderTab(hexagram)]),
    ];
    this.root.replaceChildren(...children.filter((child) => child !== null));
  }

  private renderHeader(hexagram: Hexagram): HTMLElement {
    const guide = guideOf(hexagram.number);
    const stepTo = (offset: number) => {
      const number = ((hexagram.number - 1 + offset + HEXAGRAM_COUNT) % HEXAGRAM_COUNT) + 1;
      this.callbacks.onNavigate(hexagramByNumber(number));
    };
    const iconButton = (label: string, glyph: string, onClick: () => void) =>
      h('button', {
        class: 'icon-button',
        text: glyph,
        attrs: { type: 'button', 'aria-label': label, title: label },
        on: { click: onClick },
      });
    return h('header', { class: 'panel-header' }, [
      h('div', { class: 'panel-actions' }, [
        iconButton('上一卦', '‹', () => stepTo(-1)),
        iconButton('下一卦', '›', () => stepTo(1)),
        h('span', { class: 'panel-actions-spacer' }),
        iconButton('关闭', '×', () => this.callbacks.onClose()),
      ]),
      h('div', { class: 'panel-identity' }, [
        createLabelledFigure(
          hexagram,
          this.meihua
            ? {
                highlightLine: this.meihua.snapshot.movingLine,
                upperTag: this.meihua.bodyPosition === 'upper' ? '体' : '用',
                lowerTag: this.meihua.bodyPosition === 'lower' ? '体' : '用',
              }
            : undefined,
        ),
        h('div', { class: 'panel-title' }, [
          h('p', { class: 'eyebrow', text: `第 ${hexagram.number} 卦 · ${hexagram.fullName}` }),
          h('h2', { attrs: { tabindex: '-1' } }, [
            h('span', { text: hexagram.name }),
            h('span', { class: 'pinyin', text: hexagram.pinyin }),
          ]),
          this.reading
            ? h('p', {
                class: 'cast-time',
                text: this.meihua
                  ? `梅花易数 · ${MEIHUA_MODE_TITLES[this.meihua.mode]} · ${formatCastTime(this.reading.castAt)}`
                  : `${CAST_METHOD_LABELS[this.reading.method]} · ${formatCastTime(this.reading.castAt)}`,
              })
            : null,
          this.meihua
            ? h('p', {
                class: 'cast-submeta',
                text: `${this.meihua.snapshot.inputSummary ?? this.meihua.snapshot.lunar.label} · ${LINE_POSITION_NAMES[this.meihua.snapshot.movingLine - 1]}动`,
              })
            : null,
          guide ? h('p', { class: 'keyword', text: guide.keyword }) : null,
        ]),
      ]),
      this.reading?.question
        ? h('div', { class: 'reading-question' }, [
            h('strong', { text: '本次所问' }),
            h('p', { text: this.reading.question }),
          ])
        : null,
    ]);
  }

  private renderTabs(): HTMLElement {
    const tabs = this.meihua
      ? [{ key: 'meihua' as const, label: '梅花排盘' }, ...BASE_TABS]
      : BASE_TABS;
    return h(
      'nav',
      { class: 'tabs', attrs: { role: 'tablist' } },
      tabs.map((tab) =>
        h('button', {
          class: tab.key === this.activeTab ? 'tab is-active' : 'tab',
          text: tab.label,
          attrs: {
            type: 'button',
            role: 'tab',
            'aria-selected': String(tab.key === this.activeTab),
          },
          on: {
            click: () => {
              if (tab.key === 'relations') this.callbacks.onExploreRelations(this.hexagram!);
              this.activeTab = tab.key;
              this.render();
              this.scrollToTabStart();
            },
          },
        }),
      ),
    );
  }

  /**
   * After a tab change the panel keeps its scroll offset. When the reader had
   * scrolled into the previous tab, that offset would land in the middle or at
   * the end of the new tab, so the panel scrolls back to where the tab begins.
   */
  private scrollToTabStart(): void {
    const tabs = this.root.querySelector<HTMLElement>('.tabs');
    const body = this.root.querySelector<HTMLElement>('.tab-body');
    if (!tabs || !body) {
      return;
    }
    const bodyTop = body.getBoundingClientRect().top - this.root.getBoundingClientRect().top;
    // The tab bar stays fixed at the top of the panel, so the body starts right below it.
    const tabStart = this.root.scrollTop + bodyTop - tabs.offsetHeight;
    if (this.root.scrollTop > tabStart) {
      this.root.scrollTop = tabStart;
    }
  }

  private renderTab(hexagram: Hexagram): HTMLElement {
    switch (this.activeTab) {
      case 'meihua':
        return this.meihua ? this.renderMeihuaTab(hexagram, this.meihua) : this.renderGuideTab(hexagram);
      case 'guide':
        return this.renderGuideTab(hexagram);
      case 'text':
        return this.renderTextTab(hexagram);
      case 'picture':
        return this.renderPictureTab(hexagram);
      case 'ni':
        return this.renderNiTab(hexagram);
      case 'relations':
        return this.renderRelationsTab(hexagram);
    }
  }

  private renderMeihuaTab(hexagram: Hexagram, meihua: MeihuaReading): HTMLElement {
    const { snapshot, base, nuclear, changed } = meihua;
    const { movingLine } = snapshot;
    const classic = classicOf(hexagram.number);
    const guide = guideOf(hexagram.number);
    const movingClassicLine = classic.lines[movingLine - 1];
    const movingGuideLine = guide?.lines[movingLine - 1];

    const verdictBadge = (relation: BodyUseRelation) =>
      h('span', {
        class: `meihua-verdict is-${relation.kind}`,
        text: `${relation.label} · ${relation.verdict}`,
      });

    const triadCard = (
      stage: string,
      target: Hexagram,
      opts: { highlightLine?: number; clickable: boolean; note: string },
    ): HTMLElement => {
      const upperRole =
        target === base || target === changed
          ? meihua.bodyPosition === 'upper'
            ? '体'
            : '用'
          : '上互';
      const lowerRole =
        target === base || target === changed
          ? meihua.bodyPosition === 'lower'
            ? '体'
            : '用'
          : '下互';
      const body = [
        h('span', { class: 'meihua-stage', text: stage }),
        createLineStack(target, opts.highlightLine),
        h('strong', { class: 'meihua-hex-name', text: target.fullName }),
        h('span', {
          class: 'meihua-trigram-meta',
          text: `${upperRole} ${target.upper.name}(${elementOf(target.upper)}) · ${lowerRole} ${target.lower.name}(${elementOf(target.lower)})`,
        }),
        h('span', { class: 'meihua-stage-note', text: opts.note }),
      ];
      if (opts.clickable && target.code !== hexagram.code) {
        return h(
          'button',
          {
            class: 'meihua-card is-clickable',
            attrs: { type: 'button', title: `查看第 ${target.number} 卦 ${target.fullName}` },
            on: { click: () => this.callbacks.onNavigate(target) },
          },
          body,
        );
      }
      return h('div', { class: 'meihua-card' }, body);
    };

    const relationRow = (
      stage: string,
      trigramSummary: string,
      relation: BodyUseRelation,
      showDescription = true,
    ): HTMLElement =>
      h('div', { class: 'meihua-relation-row' }, [
        h('div', { class: 'meihua-relation-head' }, [
          h('span', { class: 'meihua-relation-stage', text: stage }),
          h('span', { class: 'meihua-relation-trigram', text: trigramSummary }),
          verdictBadge(relation),
        ]),
        showDescription ? h('p', { class: 'meihua-relation-desc', text: relation.description }) : null,
      ]);

    const steps = meihuaStepsOf(meihua);

    return h('div', { class: 'meihua-tab' }, [
      section('本卦 · 互卦 · 变卦', [
        h('div', { class: 'meihua-triad' }, [
          triadCard('本卦 · 现状', base, {
            highlightLine: movingLine,
            clickable: false,
            note: `${LINE_POSITION_NAMES[movingLine - 1]}动`,
          }),
          triadCard('互卦 · 过程', nuclear, {
            clickable: true,
            note: nuclear.code === base.code ? '互卦同本卦' : '点此查看详解',
          }),
          triadCard('变卦 · 趋势', changed, {
            clickable: true,
            note: '点此查看详解',
          }),
        ]),
      ]),
      section('体用生克', [
        h('p', { class: 'hint' }, [
          h('span', {
            text: `以无动爻之${meihua.bodyPosition === 'upper' ? '上卦' : '下卦'}为体：`,
          }),
          h('strong', {
            class: 'meihua-body-highlight',
            text: `${meihua.bodyTrigram.name}（${meihua.bodyTrigram.nature} · 五行属${meihua.bodyElement}）`,
          }),
          h('span', { text: '。体为主、用为事，综合本互变三阶段观其生克。' }),
        ]),
        h('div', { class: 'meihua-relations' }, [
          relationRow(
            '当下（本用）',
            `${meihua.useTrigram.name} · ${meihua.useElement}`,
            meihua.baseRelation,
          ),
          relationRow(
            '过程（上互）',
            `${nuclear.upper.name} · ${meihua.nuclearUpperElement}`,
            meihua.nuclearUpperRelation,
            false,
          ),
          relationRow(
            '过程（下互）',
            `${nuclear.lower.name} · ${meihua.nuclearLowerElement}`,
            meihua.nuclearLowerRelation,
            false,
          ),
          relationRow(
            '结果（变用）',
            `${meihua.changedUseTrigram.name} · ${meihua.changedUseElement}`,
            meihua.changedRelation,
          ),
        ]),
      ]),
      movingClassicLine
        ? section(`动爻参考 · ${LINE_POSITION_NAMES[movingLine - 1]}`, [
            this.renderLineCard(hexagram, movingClassicLine, movingGuideLine, movingLine),
          ])
        : null,
      section(`${MEIHUA_MODE_TITLES[meihua.mode]}取数`, [
        h(
          'dl',
          { class: 'meihua-calc' },
          steps.flatMap((step) => [h('dt', { text: step.label }), h('dd', { text: step.detail })]),
        ),
      ]),
    ]);
  }

  private renderGuideTab(hexagram: Hexagram): HTMLElement {
    const guide = guideOf(hexagram.number);
    if (!guide) {
      return h('div', {}, [notice('这一卦的入门讲解还在整理中，可以先看“原文逐爻”。')]);
    }
    return h('div', {}, [
      section(
        '这一卦讲什么',
        guide.overview.map((paragraph) => h('p', { text: paragraph })),
      ),
      section('现实中的启示', [bulletList(guide.advice)]),
      section('字词', [
        h(
          'dl',
          { class: 'glossary' },
          guide.glossary.flatMap((entry) => [
            h('dt', {}, [
              h('span', { text: entry.term }),
              entry.pinyin ? h('span', { class: 'pinyin', text: entry.pinyin }) : null,
            ]),
            h('dd', { text: entry.meaning }),
          ]),
        ),
      ]),
    ]);
  }

  private renderTextTab(hexagram: Hexagram): HTMLElement {
    const classic = classicOf(hexagram.number);
    const guide = guideOf(hexagram.number);
    const classicQuote = (text: string) => h('p', { class: 'classic', text });
    const plain = (text: string | undefined) => (text ? h('p', { class: 'plain', text }) : null);
    const note = (text: string | undefined) => (text ? h('p', { class: 'note', text }) : null);

    return h('div', {}, [
      section('卦辞', [
        classicQuote(`${hexagram.name}：${classic.judgment}`),
        plain(guide?.judgmentPlain),
        note(guide?.judgmentNote),
      ]),
      section('彖传', [
        h('p', { class: 'hint', text: '《彖传》解释卦名和卦辞，说明这一卦整体的道理。' }),
        classicQuote(classic.tuan),
        plain(guide?.tuanPlain),
      ]),
      section('大象传', [
        h('p', { class: 'hint', text: '《大象传》从上下卦的自然景象出发，讲君子应当怎样效法。' }),
        classicQuote(classic.image),
        plain(guide?.imagePlain),
      ]),
      section('六爻', [
        h('p', { class: 'hint', text: '爻自下而上读：初爻在最下面，上爻在最上面。“九”是阳爻，“六”是阴爻。' }),
        ...classic.lines.map((line, index) =>
          this.renderLineCard(hexagram, line, guide?.lines[index], index + 1),
        ),
      ]),
    ]);
  }

  private renderLineCard(
    hexagram: Hexagram,
    line: ClassicLine,
    guideLine: GuideLine | undefined,
    lineNumber: number,
  ): HTMLElement {
    // 乾 and 坤 have a seventh statement that applies when all six lines change.
    const isExtraStatement = lineNumber > LINE_COUNT;
    const changed = isExtraStatement
      ? oppositeHexagram(hexagram)
      : changedHexagram(hexagram, lineNumber);
    const changeLabel = isExtraStatement ? '六爻全变' : `${LINE_POSITION_NAMES[lineNumber - 1]}变`;
    const isMoving = !isExtraStatement && this.meihua?.snapshot.movingLine === lineNumber;
    return h('article', { class: isMoving ? 'line-card is-moving-line' : 'line-card' }, [
      h('div', { class: 'line-card-head' }, [
        createLineStack(hexagram, isExtraStatement ? undefined : lineNumber),
        h('span', { class: 'line-label', text: line.label }),
        isMoving ? h('span', { class: 'moving-badge', text: '动爻' }) : null,
        h('span', { class: 'line-change' }, [
          h('span', { text: `${changeLabel} →` }),
          createHexagramChip(changed, this.callbacks.onNavigate),
        ]),
      ]),
      h('p', { class: 'classic', text: line.text }),
      h('p', { class: 'classic-minor', text: `象曰：${line.image}` }),
      guideLine ? h('p', { class: 'plain', text: guideLine.plain }) : null,
      guideLine ? h('p', { class: 'note', text: guideLine.note }) : null,
    ]);
  }

  private renderPictureTab(hexagram: Hexagram): HTMLElement {
    const picture = pictureOf(hexagram.number);
    const ni = niCommentaryOf(hexagram.number);
    const imageReading = ni?.status === 'available' ? ni.imageReading : undefined;
    return h('div', {}, [
      picture
        ? h('img', {
            class: 'picture',
            attrs: { src: picture, alt: `${hexagram.fullName}图解` },
          })
        : h('div', { class: 'picture-placeholder' }, [
            h('p', { text: '图解待补充' }),
            h('p', {
              class: 'hint',
              text: `把图片放到 src/assets/tujie/${String(hexagram.number).padStart(2, '0')}.jpg 后会显示在这里。`,
            }),
          ]),
      imageReading
        ? section('倪师《卦图象解》要点', [
            h('p', { class: 'classic-minor', text: `图中：${imageReading.scene}` }),
            imageReading.motto ? h('p', { class: 'motto', text: imageReading.motto }) : null,
            bulletList(imageReading.points),
            h('p', { class: 'hint', text: '出处见“倪师讲解”一栏。' }),
          ])
        : null,
    ]);
  }

  private renderNiTab(hexagram: Hexagram): HTMLElement {
    const ni = niCommentaryOf(hexagram.number);
    if (!ni) {
      return h('div', {}, [notice('这一卦的倪师讲解还在整理中。')]);
    }
    if (ni.status === 'missing') {
      return h('div', {}, [notice('暂缺：没有找到这一卦可靠的倪师讲解文字。'), h('p', { class: 'hint', text: ni.note })]);
    }
    return this.renderNiCommentary(hexagram, ni);
  }

  private renderNiCommentary(hexagram: Hexagram, ni: NiCommentaryAvailable): HTMLElement {
    return h('div', {}, [
      h('p', {
        class: 'hint',
        text: '以下是根据网络上流传的倪海厦《天纪》文字整理的要点摘要，不是原文，细节请以出处为准。',
      }),
      ni.humanWay.summary
        ? section('人间道：整体看法', [h('p', { text: ni.humanWay.summary })])
        : null,
      ni.humanWay.judgment
        ? section('卦辞怎么讲', [h('p', { text: ni.humanWay.judgment })])
        : null,
      ni.humanWay.lines.length > 0
        ? section('逐爻要点', [bulletList(ni.humanWay.lines)])
        : null,
      ni.divination?.length ? section('占断要点', [bulletList(ni.divination)]) : null,
      ni.yangzhai ? this.renderYangzhaiSection(hexagram, ni.yangzhai) : null,
      ni.note ? h('p', { class: 'hint', text: ni.note }) : null,
      section('出处', [sourceList(ni.sources)]),
    ]);
  }

  private renderYangzhaiSection(hexagram: Hexagram, yangzhai: YangzhaiNote): HTMLElement {
    return section('阳宅（地脉道）', [
      h('div', { class: 'yangzhai-meta' }, [
        h('div', { class: 'yangzhai-badges' }, [
          h('span', {
            class: 'yangzhai-badge',
            text: `居住者（上卦）· ${hexagram.upper.name} ${hexagram.upper.familyRole}`,
          }),
          h('span', {
            class: 'yangzhai-badge',
            text: `方位（下卦）· ${hexagram.lower.name} ${hexagram.lower.direction}`,
          }),
        ]),
        h('p', { class: 'yangzhai-placement', text: yangzhai.placement }),
        yangzhai.timing
          ? h('p', { class: 'yangzhai-timing' }, [
              h('strong', { text: '成立时机：' }),
              document.createTextNode(yangzhai.timing),
            ])
          : null,
      ]),
      bulletList(yangzhai.effects),
      yangzhai.cautions?.length
        ? h('div', { class: 'yangzhai-cautions' }, [
            h('p', { class: 'yangzhai-cautions-title', text: '注意事项与禁忌' }),
            bulletList(yangzhai.cautions),
          ])
        : null,
      h('p', {
        class: 'hint',
        text: '通用忌讳（厨房压西北/西南/正东、厕所居中宫、南半球南北对调等）可点顶栏「新手指南」查看。',
      }),
    ]);
  }

  private renderRelationsTab(hexagram: Hexagram): HTMLElement {
    const relationCard = (
      color: string,
      title: string,
      explanation: string,
      target: Hexagram,
    ): HTMLElement =>
      h('article', { class: 'relation-card', attrs: { style: `--relation-color: ${color}` } }, [
        h('div', { class: 'relation-head' }, [
          h('span', { class: 'relation-title', text: title }),
          target.code === hexagram.code
            ? h('span', { class: 'relation-self', text: '就是它自己' })
            : createHexagramChip(target, this.callbacks.onNavigate),
        ]),
        h('p', { text: explanation }),
      ]);

    return h('div', {}, [
      section('三种结构关系', [
        relationCard(
          'var(--relation-opposite)',
          '错卦',
          '六爻的阴阳全部相反。它是同一件事的反面，在球上位于正对面，用虚线穿过球心相连。',
          oppositeHexagram(hexagram),
        ),
        relationCard(
          'var(--relation-reversed)',
          '综卦',
          '把整个卦上下颠倒。它相当于站到对方的位置，回头看同一件事。',
          reversedHexagram(hexagram),
        ),
        relationCard(
          'var(--relation-nuclear)',
          '互卦',
          '取二、三、四爻作下卦，三、四、五爻作上卦。它是藏在卦内部的结构，常用来看事情发展的过程。',
          nuclearHexagram(hexagram),
        ),
      ]),
      section('变卦：只变一爻', [
        h('p', {
          class: 'hint',
          text: '某一爻由阴变阳或由阳变阴，就得到一个新的卦。球上的金色连线就是这六条路。',
        }),
        h(
          'div',
          { class: 'change-grid' },
          LINE_POSITION_NAMES.map((name, index) =>
            h('div', { class: 'change-item' }, [
              h('span', { class: 'change-name', text: `${name}变` }),
              createHexagramChip(changedHexagram(hexagram, index + 1), this.callbacks.onNavigate),
            ]),
          ),
        ),
      ]),
    ]);
  }
}
