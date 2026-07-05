// 16-color palette (VIC-II hardware palette — period-correct for 1983).
// Tile art indexes into this with hex digits 0-f; '.' means index 0 (black).
export const PALETTE = [
  '#000000', // 0 black
  '#ffffff', // 1 white
  '#883932', // 2 red
  '#67b6bd', // 3 cyan
  '#8b3f96', // 4 purple
  '#55a049', // 5 green
  '#40318d', // 6 blue
  '#bfce72', // 7 yellow
  '#8b5429', // 8 orange
  '#574200', // 9 brown
  '#b86962', // a light red
  '#505050', // b dark grey
  '#787878', // c grey
  '#94e089', // d light green
  '#7869c4', // e light blue
  '#9f9f9f', // f light grey
];

export const RGB = PALETTE.map(h => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
]);
