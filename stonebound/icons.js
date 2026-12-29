const shapes = {
  shield: 'M12 2 21 5v6q-1 7-9 11Q4 18 3 11V5Z M12 6v11',
  book: 'M12 6q-6-4-10-2v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
  sword: 'M3 3l5 1 11 12-3 3L4 8ZM13 20l7-7m-2 5 4 4',
  medal: 'M4 3h6l6 9M20 3h-6l-2 3M5 3l5 9M12 11a5.5 5.5 0 1 0 .01 0M12 14v4m-2-2h4',
  pause: 'M7 5v14M9 5v14M15 5v14M17 5v14',
  turn: 'M2 14a10 5 0 1 1 5 4m1-4-2 4 4 4M9 9l3-6 3 6',
  overview: 'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6M6 12l6-4 6 4-6 4Z',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  stone: 'M2 12h20v8H2ZM6 12V4h12v8M12 12v8',
  hammer: 'M3 9l7-7 11 11-5 5-8-8-3 1ZM11 14l-7 8-2-2 7-8',
  swap: 'M3 7h17l-4-4M21 17H4l4 4',
  rotate: 'M20 6v6h-6m6 0a8 8 0 1 0-3 6',
  undo: 'M3 9h11a6 6 0 0 1 0 12h-2M9 3 3 9l6 6',
  next: 'M4 12h16m-7-7 7 7-7 7',
  tower: 'M4 3h4v4h2V3h4v4h2V3h4v7l-3 2 2 9H5l2-9-3-2ZM7 12h10M11 21v-5h2v5',
  mill: 'M9 12 3 8l2-4 7 6 4-7 4 2-6 7 7 4-2 4-7-6-4 7-4-2 6-7Z',
  fire: 'M11 2q8 6 6 13l3-5q4 11-8 12Q0 21 5 8l2 5q6-5 4-11Z',
  target: 'M12 4a8 8 0 1 0 .01 0M12 2v6m0 8v6M2 12h6m8 0h6M11 12h2',
  ball: 'M4 13 19 3l3 5-11 7M16 5l3 5M3 17a4 4 0 1 0 8 0 4 4 0 1 0-8 0M11 17l10 4',
  cat: 'M3 19h18L14 9l-5 10M17 18 7 4M3 3h7q-2 6-7 0Z',
  arrow: 'M3 21 21 3l-2 6m2-6-6 2M4 5q9-2 15 15L5 19Z',
  arrows: 'M2 14 14 2m-5 1 5-1-1 5M4 20 21 3l-1 5m1-5-5 1M11 21 21 11m-5 1 5-1-1 5',
  drop: 'M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2ZM8 15q0 3 3 3',
  check: 'M3 12l6 6 12-13',
  close: 'M5 5l14 14M19 5 5 19',
  flag: 'M5 22V3q4-2 8 0t8 0v11q-5 2-8 0t-8 0',
}
export const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  shapes[name] +
  '"/></svg>'
