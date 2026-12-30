// Four-ink miniature for the Sharez launcher while the full game preview loads.
export default function cover(g) {
  const ink = '#000000',
    paper = '#ffffff',
    stone = '#55ffff',
    shade = '#ff55ff'
  function rect(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function hatch(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = j % 2; i < w; i += 2) rect(x + i, y + j, 1, 1, c)
  }
  rect(0, 0, 160, 100, ink)
  hatch(0, 0, 160, 68, stone)
  for (let i = 0; i < 160; i++) {
    let y = Math.round(36 + 7 * Math.sin(i / 23) + 6 * Math.cos(i / 8))
    rect(i, y, 1, 82 - y, ink)
    rect(i, y, 1, 2, shade)
  }
  rect(91, 26, 47, 45, paper)
  rect(123, 26, 15, 45, stone)
  for (const x of [98, 119]) {
    rect(x, 8, 6, 16, paper)
    rect(x - 1, 7, 8, 2, ink)
  }
  for (let j = 0; j < 20; j++) {
    rect(103 - j, 11 + j, 22 + j * 2, 1, ink)
    if (j % 3 === 0) rect(103 - j, 11 + j, 22 + j * 2, 1, shade)
  }
  rect(89, 33, 36, 13, ink)
  for (let i = 90; i < 125; i += 5) rect(i, 35, 2, 9, shade)
  for (let x of [99, 114, 129]) rect(x, 51, 3, 7, ink)
  rect(20, 50, 128, 30, stone)
  for (let x = 20; x <= 140; x += 9) rect(x, 46, 6, 5, stone)
  hatch(20, 55, 128, 25, ink)
  rect(30, 34, 32, 46, paper)
  for (let i = 30; i < 62; i += 8) rect(i, 30, 5, 5, paper)
  hatch(52, 35, 10, 45, shade)
  rect(38, 44, 3, 11, ink)
  rect(48, 44, 3, 11, ink)
  rect(93, 59, 17, 21, ink)
  rect(96, 56, 11, 4, ink)
  for (let j = 0; j < 15; j++) rect(92 - j * 2, 80 + j, 20, 1, j % 3 ? shade : ink)
  for (let i = 0; i < 34; i++)
    rect((i * 47) % 160, 82 + ((i * 13) % 18), 6 + (i % 4), 1, i % 4 ? stone : paper)
}
