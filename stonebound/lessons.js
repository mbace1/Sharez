// Three real actions, using the same walls, ammunition and guns as a campaign.
export const lessons = [
  ['arrows', 'Tap the ship', 'One shot will sink it.', 'Fire'],
  ['hammer', 'Tap the gold gap', 'Seal both stones with one tap.', 'Repair'],
  ['ball', 'Tap the blue +', 'Station a cannon inside the wall.', 'Place'],
]
export function opening(Campaign, send) {
  const g = new Campaign()
  g.build([...g.breaches])
  g.arm()
  g.fight()
  g.raid()
  g.battery = []
  g.units[0].cd = 10
  g.send = send
  return g
}
export function lessonStep(game) {
  return game.phase === 'battle' ? 0 : game.phase === 'build' ? 1 : 2
}
export const guide = [
  [
    'pad',
    'Controller and keyboard',
    'Move the cursor with the left stick or arrows. Use the bottom button or Space to select. Shoulders or Q and E cycle commands. Use the left face button or C to run the highlighted command, the right button or X to cancel and the top button or V for the main action. Pan with the right stick or WASD. Triggers or − and + zoom. Use Select or F for the whole map, and left stick click or R to turn. Press Start or Enter to pause.',
  ],
  [
    'stone',
    'Fortify',
    'Tap a gold gap to close it or choose Repair all. Outposts buy advantages with spare stone. For custom walls, choose Walls, tap ground, rotate the piece and press Build. Undo refunds the stone.',
  ],
  [
    'ball',
    'Deploy',
    'Choose a weapon, then tap a blue +. Undo returns it to your supplies. Auto fight places any remaining guns and starts the siege.',
  ],
  [
    'target',
    'Aim',
    'Tap an enemy or a red edge arrow to fire the keep cannon. Fire chooses a threat for you. Other guns fire on their own and deal +1 against your target. Three direct hits earn one shield each siege. Quick consecutive kills cut two seconds off skill cooldowns.',
  ],
  [
    'arrows',
    'Barrage',
    'Choose Barrage, then tap a target or the ground. You can also drag from an ability to preview its area, then release to fire. Drag back to cancel. A number on a button shows seconds until it is ready again.',
  ],
  [
    'drop',
    'Tar pit',
    'Tap Tar pit, then a group to slow it. Tap the same ability button again to cancel before aiming.',
  ],
  [
    'hammer',
    'Mend',
    'Choose Mend, then tap a highlighted wall or gap to restore one section. Keep enemies outside until time runs out.',
  ],
  [
    'overview',
    'Move the camera',
    'Drag to pan and pinch to zoom. The corner brackets fit the entire island. Tap again to return. The curved arrow rotates the view.',
  ],
  [
    'mill',
    'Expand',
    'Enclose a watchtower for another gun, a quarry for stronger walls, a mill for eight stones or a beacon for faster ability recovery.',
  ],
  [
    'shield',
    'Survive nine sieges',
    'Pause to switch automatic aim between the keep, the nearest foe and siege engines. Relaxed has no build timer and restores one missing shield after a victory. In Standard from siege two, your first stone starts a 45-second timer. Switch in Pause. Lost sieges can be retried.',
  ],
]
