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
    'Tap a gold gap, check the preview and press Build. Tap the same tile twice for a shortcut. Swap changes the piece, Rotate turns it and Patch selects one block. Undo refunds stones.',
  ],
  [
    'ball',
    'Deploy',
    'Choose a weapon and tap a blue +. Check its range, then press Place. Auto puts your selected weapon on a free tile. Press Fight to start the siege.',
  ],
  [
    'target',
    'Aim',
    'Guns fire on their own. Tap a foe or its red marker to focus fire for +1 damage. Tap open ground to clear focus. A red edge arrow points to a foe off screen.',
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
    'Choose Mend, then tap a highlighted wall or gap to restore one section. Keep enemies outside for 56 seconds and repair before the next siege.',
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
    'Threat targets enemies near the keep. Tap to switch to Nearest or Siege. From siege two, the 45-second building clock starts with your first stone. Each siege saves a checkpoint on this device.',
  ],
]
