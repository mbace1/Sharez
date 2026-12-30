// The weather, as layers over one map. A layer is only data: what it is called, what the
// flying feels like (`rules`, read by flysim.js), what the country looks like (`look`,
// read by world.js) and what stands at each kind of place (`homes`, read by props.js).
// LAYERS.md says how to add one.
export const LAYERS = {
  summer: {
    name: 'SUMMER', line: 'The sun does not set.', home: 'SAUNA', homes: 'sauna', fisher: 'boat',
    rules: { wind: 0, burn: 1, tree: 5, warm: 5 },
    look: {
      sky: ['#17627a', '#2b7d90', '#5a9ba0', '#96b7a8', '#d3c8a8', '#f6c9a2', '#ffc9a6'], haze: 0xffc9a6, near: 420, far: 2300, hemi: [0xfff4e0, 0x8a7f9a, 2.1], key: [0xffe2b8, 2], sun: 0xff7a59,
      sea: 0x115468, shore: 0x4f93a0, land: 0xe9e3c4, russia: 0xc63a2b, other: 0x7aa59a, lake: 0x2a86a0, bank: 0xb9cf9e, road: 0xb79f86, line: 0xf3ecd8, fields: [0xd6dcab, 0xc3d3a0, 0xf2e6b0, 0xdfe0b8],
      spruce: [0x5e8f74, 0x4f8069, 0x76a37c, 0x3f7263], birch: [0xa9c56a, 0x93b85f], fell: 0x8fae93, cloud: 0xffffff, cap: 0, fall: null,
    },
  },
  rain: {
    name: 'RAIN', line: 'Gusts push you about.', home: 'COTTAGE', homes: 'cottage', fisher: 'boat',
    rules: { wind: 17, burn: 1, tree: 5, warm: 5.4 },
    look: {
      sky: ['#22303f', '#2a3b4a', '#344957', '#425a66', '#546d76', '#698088', '#7c9196'], haze: 0x7c9196, near: 200, far: 1500, hemi: [0xc6d6dc, 0x4a5560, 2.0], key: [0xdde8ee, 0.9], sun: null,
      sea: 0x1b3d4c, shore: 0x5c7f88, land: 0xa9a878, russia: 0x8f3a33, other: 0x5f7f78, lake: 0x2f5f70, bank: 0x7f8f62, road: 0x6a6762, line: 0xc9c3ae, fields: [0x8f9a5e, 0xb0924e, 0x5f7d84, 0x9aa06a],
      spruce: [0x36594d, 0x2f5047, 0x436a55, 0x294740], birch: [0xe0a02e, 0xd0702a], fell: 0x6f7f78, cloud: 0x6d7d86, cap: 0, fall: 'rain',
    },
  },
  snow: {
    name: 'SNOW', line: 'Cold fuel, warm cabins.', home: 'SNOW CABIN', homes: 'cabin', fisher: 'ice',
    rules: { wind: 5, burn: 1.18, tree: 4, warm: 7 },
    look: {
      sky: ['#0b1534', '#101f47', '#182c5c', '#264173', '#3f5b8c', '#6a80aa', '#93a3c4'], haze: 0x93a3c4, near: 260, far: 1700, hemi: [0xcfdcff, 0x5f6c9c, 1.9], key: [0xe6ecff, 1.3], sun: null,
      sea: 0x16365a, shore: 0x9fc0dc, land: 0xe8eefa, russia: 0xb65a5e, other: 0xc3d2e4, lake: 0x9cc6e0, bank: 0xffffff, road: 0xb4c0d6, line: 0xffffff, fields: [0xd8e2f4, 0xf6f9ff, 0xcfdaf0, 0xe0e8f8],
      spruce: [0x37596a, 0x2f4d62, 0x416677, 0x2a455a], birch: [0xd5e0f2, 0xc3d0e8], fell: 0xd8e2f4, cloud: 0x8794b8, cap: 1, fall: 'snow',
    },
  },
};
export const ORDER = ['summer', 'rain', 'snow'];
