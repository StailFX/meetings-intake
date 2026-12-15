const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7 7-7-7 7-7',
  login: 'M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M3 12h12m-5-5 5 5-5 5',
  reset: 'M4 4v6h6M4 10a8.4 8.4 0 1 1 .6 6',
  check: 'm4 12 5 5L20 6',
  wave: 'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4',
  quote: 'M10 6H5a2 2 0 0 0-2 2v5h5q0 4-4 5m6-12v6q0 6-6 6M21 6h-5a2 2 0 0 0-2 2v5h5q0 4-4 5m6-12v6q0 6-6 6',
  play: 'M7 5.3q0-1.6 1.5-.8L20 11q1.6 1 0 2L8.5 19.5q-1.5.8-1.5-.8Z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
}

export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  const solid = name === 'play' || name === 'pause'
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
    fill={solid ? 'currentColor' : 'none'} stroke={solid ? 'none' : 'currentColor'}
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
