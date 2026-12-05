# Sharez

Home of **TOOBERZ** — a couch tube-racing game. Grab a tube, race the rapids
against your friends, and use whatever the floating crates hand you: slingshot,
water balloon, paddle, squirt gun, duck mine, pool noodle, air horn, bubble
wand, homing duck. First across wins. The ducks are mines.

## Play

No build step. Serve this folder and open it:

```
python3 -m http.server 8000     # then http://localhost:8000/
```

`?seed=N` pins the course.

| | Keyboard 1 | Keyboard 2 | Gamepad (up to 4) |
|---|---|---|---|
| Join | Space | Enter | A |
| Paddle | WASD | Arrows | Left stick |
| Aim | where you paddle | where you paddle | Right stick |
| Use weapon (hold to pull back a sling or balloon) | Space | Enter | RT / RB / X |
| Hop | Left Shift | Right Shift | A |

`B` / `Y` in the lobby changes the number of CPU tubers, `Esc` / Start pauses,
`M` mutes.

## Test

```
node test/core.mjs                              # the rules, bare node
NODE_PATH=$(npm root -g) node test/smoke.cjs    # a browser (needs Playwright)
```

See `CLAUDE.md` for how it is put together and `VERSIONS.md` for what shipped.
