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
    'Fortify',
    [
      [
        'hammer',
        'Close the gold gaps',
        'Tap a gap or choose Repair all. A sealed wall protects the keep. Undo refunds the stone.',
      ],
      [
        'mill',
        'Spend spare stone',
        'Outposts can add a gun, strengthen walls, supply stone or speed up skills.',
      ],
      [
        'stone',
        'Shape a wall',
        'Choose Walls, tap ground, rotate the piece and press Build. Use Single for a tight spot.',
      ],
    ],
  ],
  [
    'Deploy',
    [
      [
        'ball',
        'Place a gun',
        'Select a weapon and tap a blue + inside the wall. Undo returns it. Auto fight places all spare guns.',
      ],
      [
        'arrow',
        'Pick a crew',
        'Cannons hit hard. Ballistas fire quickly. Catapults scatter packed troops. Trebuchets reach farther.',
      ],
      [
        'sword',
        'Start the siege',
        'Press Fight. Your crews shoot automatically. Some crews follow you to the next landscape.',
      ],
    ],
  ],
  [
    'Defend',
    [
      [
        'target',
        'Fire from the keep',
        'Tap a foe or red arrow, or press Fire for a target. Land three hits for a shield. Survive until the timer ends.',
      ],
      [
        'arrows',
        'Slow time to aim',
        'Choose a skill, then tap the map. Barrage blasts a group. Tar pit slows it. Mend repairs a wall. Tap the skill again to cancel.',
      ],
      [
        'medal',
        'Chain your shots',
        'Defeat foes within 3.5 seconds of each other to cut two seconds off skill cooldowns.',
      ],
    ],
  ],
  [
    'Controls',
    [
      [
        'overview',
        'Touch or mouse',
        'Drag to pan. Pinch or scroll to zoom. The brackets fit the island. Drag a skill onto the map to preview its reach.',
      ],
      [
        'pad',
        'Controller',
        'Left stick aims. Right stick pans. Triggers zoom. Bottom selects, top runs the main action. Shoulders cycle tools, left uses one and right cancels. Start pauses.',
      ],
      [
        'book',
        'Keyboard',
        'Arrows aim. Space selects. V runs the main action. Q and E cycle tools, C uses one and X cancels. WASD pan, − and + zoom. Enter pauses.',
      ],
    ],
  ],
  [
    'Pace',
    [
      [
        'leaf',
        'Relaxed',
        'Build without a timer. Recover one missing shield after a win, up to seven. Switch pace in Pause.',
      ],
      [
        'sword',
        'Standard',
        'From siege two, your first stone starts a 45-second clock. Protect the gate against extra rams.',
      ],
      [
        'tower',
        'Return to a siege',
        'Retry a defeat with your upgrades. The game saves each siege and unclaimed rewards in this browser.',
      ],
    ],
  ],
]
