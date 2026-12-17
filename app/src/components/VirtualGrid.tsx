import { For, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
import type { JSX } from 'solid-js';

export default function VirtualGrid<T>(props: {
  items: T[];
  renderItem: (item: T, index: number) => JSX.Element;
  resetKey: string;
  ariaLabel: string;
  minColumnWidth?: number;
  itemHeight?: number;
  gap?: number;
  overscanRows?: number;
}) {
  const gap = () => props.gap ?? 12;
  const itemHeight = () => props.itemHeight ?? 190;
  const minColumnWidth = () => props.minColumnWidth ?? 240;
  const overscan = () => props.overscanRows ?? 2;
  const [width, setWidth] = createSignal(0);
  const [height, setHeight] = createSignal(520);
  const [scrollTop, setScrollTop] = createSignal(0);
  let viewport!: HTMLDivElement;
  let lastKey = '';

  const columns = createMemo(() => Math.max(1, Math.floor((width() + gap()) / (minColumnWidth() + gap()))));
  const rowHeight = () => itemHeight() + gap();
  const rows = createMemo(() => Math.ceil(props.items.length / columns()));
  const viewportRows = createMemo(() => Math.max(1, Math.ceil(height() / rowHeight())));
  const startRow = createMemo(() => Math.max(0, Math.floor(scrollTop() / rowHeight()) - overscan()));
  const endRow = createMemo(() => Math.min(rows(), startRow() + viewportRows() + overscan() * 2));
  const visibleItems = createMemo(() => {
    const start = startRow() * columns();
    const end = Math.min(props.items.length, endRow() * columns());
    return props.items.slice(start, end).map((item, offset) => ({ item, index: start + offset }));
  });
  const topPad = createMemo(() => startRow() * rowHeight());
  const bottomPad = createMemo(() => Math.max(0, (rows() - endRow()) * rowHeight()));

  const syncSize = () => {
    if (!viewport) return;
    setWidth(viewport.clientWidth);
    setHeight(viewport.clientHeight);
  };

  createEffect(() => {
    const key = props.resetKey;
    if (key === lastKey) return;
    lastKey = key;
    setScrollTop(0);
    if (viewport) viewport.scrollTop = 0;
  });

  onMount(() => {
    syncSize();
    const observer = new ResizeObserver(syncSize);
    observer.observe(viewport);
    onCleanup(() => observer.disconnect());
  });

  return (
    <div
      class="virtual-grid"
      ref={viewport}
      role="region"
      aria-label={props.ariaLabel}
      tabindex="0"
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div aria-hidden="true" style={{ height: `${topPad()}px` }} />
      <div
        class="virtual-row-grid"
        style={{
          'grid-template-columns': `repeat(${columns()}, minmax(0, 1fr))`,
          'grid-auto-rows': `${itemHeight()}px`,
          gap: `${gap()}px`
        }}
      >
        <For each={visibleItems()}>
          {(entry) => props.renderItem(entry.item, entry.index)}
        </For>
      </div>
      <div aria-hidden="true" style={{ height: `${bottomPad()}px` }} />
    </div>
  );
}
