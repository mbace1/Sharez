const shapes = {
  leaf: 'M4 20 17 7M7 17Q1 8 20 3Q20 21 7 17ZM12 12 12 8M12 12l5 1',
  chevron: 'M6 9l6 6 6-6',
  book: 'M12 6q-6-4-10-2v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
  medal: 'M4 3h6l6 9M20 3h-6l-2 3M5 3l5 9M12 11a5.5 5.5 0 1 0 .01 0M12 14v4m-2-2h4',
  pause: 'M7 5v14M9 5v14M15 5v14M17 5v14',
  turn: 'M2 14a10 5 0 1 1 5 4m1-4-2 4 4 4M9 9l3-6 3 6',
  overview: 'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6M6 12l6-4 6 4-6 4Z',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  stone: 'M2 12h20v8H2ZM6 12V4h12v8M12 12v8',
  swap: 'M3 7h17l-4-4M21 17H4l4 4',
  rotate: 'M20 6v6h-6m6 0a8 8 0 1 0-3 6',
  undo: 'M3 9h11a6 6 0 0 1 0 12h-2M9 3 3 9l6 6',
  next: 'M4 12h16m-7-7 7 7-7 7',
  tower: 'M4 3h4v4h2V3h4v4h2V3h4v7l-3 2 2 9H5l2-9-3-2ZM7 12h10M11 21v-5h2v5',
  mill: 'M9 12 3 8l2-4 7 6 4-7 4 2-6 7 7 4-2 4-7-6-4 7-4-2 6-7Z',
  fire: 'M11 2q8 6 6 13l3-5q4 11-8 12Q0 21 5 8l2 5q6-5 4-11Z',
  check: 'M3 12l6 6 12-13',
  close: 'M5 5l14 14M19 5 5 19',
  flag: 'M5 22V3q4-2 8 0t8 0v11q-5 2-8 0t-8 0',

  ball: 'M5 11 3 8l15-5 2 6-10 3M17 4l2 5M4 13h8l6 5h4v2h-6l-4-3M11 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM7 17h.1',
  arrow: 'M4 20 21 3m-6 0h6v6M4 7l13 13M4 7q12-2 13 13M4 7l3 10 10 3M3 16v5h5',
  cat: 'M5 18l6-11 5 11M5 7l13 9M3 8Q3 3 8 3M4 17h16m-12 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  arrows: 'M4 20 20 4m-5 0h5v5M3 12l9-9H8m4 0v4M12 21l9-9h-4m4 0v4M7 17v4M7 17H3',
  drop: 'M12 2Q10 7 6 12a7 7 0 1 0 12 0Q14 7 12 2ZM8 15q0 3 3 3',
  hammer: 'M3 18l10-10 3 3L6 21H3ZM10 5l4-3 8 8-4 4ZM4 8H2m5-3L5 3m10 14v4m3-5 3 3',
  shield: 'M12 2Q8 5 4 5v7q0 6 8 10 8-4 8-10V5q-5 0-8-3Zm0 5v10',
  sword: 'M7 13 17 3l4 0v4L11 17M4 11l9 9M9 15l-6 6M2 19l3 3',
  target: 'M12 2v5m0 10v5M2 12h5m10 0h5M12 4a8 8 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0',
  pad: 'M7 6h10q4 0 5 12-1 4-6-2H8q-5 6-6 2Q3 6 7 6ZM6 11h4m-2-2v4m7-1h.1m2-2h.1',
}
export function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    shapes[name] +
    '"/></svg>'
  )
}
