const PATHS = {
  play: 'M7 4.5v15l12-7.5z',
  back: 'M15 5l-7 7 7 7',
  download: 'M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zm9 2l-4-4',
  share: 'M10 14L20 4m0 0h-6m6 0v6M18 14v4.5a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 014 18.5v-11A1.5 1.5 0 015.5 6H10',
  book: 'M4 5.5A1.5 1.5 0 015.5 4H11v16H5.5A1.5 1.5 0 014 18.5zM20 5.5A1.5 1.5 0 0018.5 4H13v16h5.5a1.5 1.5 0 001.5-1.5z',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zm0-13v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4',
  moon: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z',
  copy: 'M9 9h10v11H9zM5 15V4h10',
  code: 'M9 7l-5 5 5 5m6-10l5 5-5 5',
  wand: 'M5 19L15 9m2-5v3m3 1h-3m-1-3l1.5 1.5M19 4.5L17.5 6',
  trash: 'M5 7h14M10 11v6m4-6v6M6 7l1 12.5h10L18 7M9 7V4.5h6V7',
  table: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14',
  braces: 'M9 4H8a2 2 0 00-2 2v3.5L4.5 12 6 14.5V18a2 2 0 002 2h1m6-16h1a2 2 0 012 2v3.5l1.5 2.5-1.5 2.5V18a2 2 0 01-2 2h-1',
  menu: 'M4 7h16M4 12h16M4 17h16',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zm0-13v4.5l3 2',
  spark: 'M12 3v4m0 10v4M3 12h4m10 0h4',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'play' ? 0 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Four linked nodes: the sample schema in miniature. */
export function Logo() {
  return (
    <svg className="logo" width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M8 8L24 8M8 8L16 24M24 8L16 24M24 8L26 22" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="8" cy="8" r="4" fill="var(--c-studio)" />
      <circle cx="24" cy="8" r="4" fill="var(--c-game)" />
      <circle cx="16" cy="24" r="4" fill="var(--c-review)" />
      <circle cx="26" cy="22" r="2.6" fill="var(--c-author)" />
    </svg>
  );
}
