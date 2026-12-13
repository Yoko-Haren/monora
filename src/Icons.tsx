const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  up: 'M5 19 19 5M6 5h13v13',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',
  bag: 'M4 7h16l1 14H3L4 7Zm5 1V5a3 3 0 0 1 6 0v3',
  moon: 'M21 14A9 9 0 0 1 10 3a9.1 9.1 0 1 0 11 11Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0zM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  menu: 'M2 8h20M2 16h20',
  close: 'M5 5l14 14M19 5 5 19',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  check: 'M4 12l5 5L20 6',
  receipt: 'M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21V3Zm4 6h6m-6 4h4',
  cube: 'M12 2 3 7v10l9 5 9-5V7L12 2Zm0 20V12m9-5-9 5-9-5',
  down: 'm6 9 6 6 6-6',
  heart: 'M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6Z',
}
export function Icon({ name, size = 21 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
export function Logo({ href = '#home' }: { href?: string }) {
  return (
    <a href={href} className="logo inline-flex items-center" aria-label="Monora home">
      <svg
        aria-hidden="true"
        width="40"
        height="38"
        viewBox="0 0 48 44"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
      >
        <g transform="rotate(-32 24 22)">
          <ellipse cx="24" cy="22" rx="23" ry="9.6" />
          <ellipse cx="24" cy="22" rx="13" ry="18" />
        </g>
      </svg>
      monora
    </a>
  )
}
