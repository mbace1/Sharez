const shapes = {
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
}
const miniatures = ['ball', 'arrow', 'cat', 'arrows', 'drop', 'hammer', 'shield', 'sword', 'target']
export function icon(name) {
  const n = miniatures.indexOf(name)
  if (n >= 0)
    return (
      '<i aria-hidden="true" class="miniature" style="background-position:' +
      [0, 50, 100][n % 3] +
      '% ' +
      [0, 48, 96][Math.floor(n / 3)] +
      '%"></i>'
    )
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    shapes[name] +
    '"/></svg>'
  )
}
