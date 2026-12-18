import { For, createEffect, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
import type { JSX } from 'solid-js';

const scrollPositions = new Map<string, number>();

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
  const [medium, setMedium] = createSignal(false);
  let viewport!: HTMLDivElement;
  let lastKey = '';

  const columns = createMemo(() => {
    const raw = Math.max(1, Math.floor((width() + gap()) / (minColumnWidth() + gap())));
    return medium() ? Math.min(raw, 2) : raw;
  });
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
    if (lastKey && viewport) scrollPositions.set(lastKey, viewport.scrollTop);
    lastKey = key;
    const saved = scrollPositions.get(key) ?? 0;
    setScrollTop(saved);
    if (viewport) {
      viewport.scrollTop = saved;
      if (saved > 0) {
        queueMicrotask(() => {
          if (viewport && lastKey === key) viewport.scrollTop = saved;
        });
      }
    }
  });

  onMount(() => {
    syncSize();
    const key = props.resetKey;
    const saved = scrollPositions.get(key) ?? 0;
    if (saved > 0) {
      setScrollTop(saved);
      queueMicrotask(() => { if (viewport) viewport.scrollTop = saved; });
    }
    const observer = new ResizeObserver(syncSize);
    observer.observe(viewport);
    onCleanup(() => {
      if (viewport && lastKey) scrollPositions.set(lastKey, viewport.scrollTop);
      observer.disconnect();
    });
  });

  onMount(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 600px) and (max-width: 1024px)');
    setMedium(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setMedium(event.matches);
    mq.addEventListener?.('change', onChange);
    onCleanup(() => mq.removeEventListener?.('change', onChange));
  });

  return (
    <div
      class="virtual-grid"
      ref={viewport}
      role="region"
      aria-label={props.ariaLabel}
      tabindex="0"
      onScroll={(e) => {
        const top = e.currentTarget.scrollTop;
        setScrollTop(top);
        if (lastKey) scrollPositions.set(lastKey, top);
      }}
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
