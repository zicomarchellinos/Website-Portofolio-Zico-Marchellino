// Escape the Villa — denah villa. # dinding, D pintu, G gerbang, P kolam, . lantai
export const MAP = [
  "##########################",
  "#........#.......#.......#",
  "#........#.......#.......#",
  "#........D...PP..D.......#",
  "#........#...PP..#.......#",
  "####D#####...PP..#####D###",
  "#........#.......#.......#",
  "#........D.......D.......#",
  "#........#.......#.......#",
  "#........#####D#####D#####",
  "#........#...............#",
  "####D#####...............#",
  "#........#...............#",
  "#........D.......#...#...#",
  "#........#.......#...#...#",
  "##########...#...#####D###",
  "#............#...........#",
  "#............D...........#",
  "#............#...........#",
  "############GG############",
];
// Pintu-pintu tambahan dibuat dari sel 'D' di denah; sel huruf = lantai berlabel ruangan.
export const ITEMS = [
  { id:'keris', ico:'🗡️', name:'Keris Pusaka', x:4.5, y:2.5, room:'Kamar Utama Lantai 2', floor:2 },
  { id:'kemenyan', ico:'🪔', name:'Kemenyan', x:2.5, y:7.5, room:'Ruang Makan', floor:1 },
  { id:'bunga', ico:'🌺', name:'Bunga Tujuh Rupa', x:16.5, y:3.5, room:'Kolam Renang', floor:1 },
];
// Lantai 2: kamar utama, kamar anak, balkon, ruang baca. S = tangga.
export const MAP2 = [
  "##########################",
  "#........#.......#.......#",
  "#........D.......D.......#",
  "#........#.......#.......#",
  "#........#...M...#.......#",
  "####D#####.......#####D###",
  "#........#...............#",
  "#........D....BALKON.....#",
  "#........#...............#",
  "#........#####D#####.....#",
  "#........#...............#",
  "#........D...........S...#",
  "#........#...............#",
  "####D#####...............#",
  "#........#...............#",
  "##########...............#",
  "#........................#",
  "#........................#",
  "#........................#",
  "##########################",
];
export const STAIRS = { x:22.5, y:11.5 };
// Nama ruangan per zona (lantai 1 & 2)
export function roomName(floor,x,y){
  if(floor===2){
    if(y<6&&x<10) return '🛏️ Kamar Utama · Lantai 2';
    if(y<6&&x<18) return '🪞 Kamar Anak · Lantai 2';
    if(y<6) return '📚 Ruang Baca · Lantai 2';
    if(y<10&&x>=10) return '🌙 Balkon · Lantai 2';
    if(x<10) return '🛋️ Ruang Keluarga · Lantai 2';
    return 'Lantai 2';
  }
  if(y<6&&x<10) return '🕯️ Ruang Ritual';
  if(y<6&&x<18) return '🏊 Kolam Renang';
  if(y<6) return '🛏️ Kamar Tidur';
  if(y<10&&x<10) return '🍽️ Ruang Makan';
  if(y<10&&x<18) return '🛋️ Ruang Tamu';
  if(y<10) return '🚿 Kamar Mandi';
  if(y<16&&x<10) return '🎱 Ruang Billiard';
  if(y<16) return '🏛️ Lobi';
  if(x<13) return '🌺 Teras';
  return '🚗 Garasi';
}
export const BATTERIES = [ {x:22.5,y:2.5},{x:2.5,y:13.5},{x:22.5,y:17.5},{x:12.5,y:11.5} ];
export const WARDROBES = [ {x:23.5,y:6.5},{x:1.5,y:11.5},{x:20.5,y:13.5} ];
export const MIRROR = { x:21.5, y:4.5 };
export const POOL = { x:14.5, y:3.5 };
export const GATE = { x:12.5, y:18.6 };
export const START = { x:12.5, y:17.2, a:-Math.PI/2 };
export const WAYPOINTS = [
  {x:12.5,y:11.5},{x:12.5,y:7.5},{x:4.5,y:7.5},{x:12.5,y:2.5},
  {x:21.5,y:7.5},{x:21.5,y:2.5},{x:12.5,y:16.5},{x:4.5,y:13.5},{x:21.5,y:16.5},
];
export function tileAt(map,x,y){
  const gx=Math.floor(x), gy=Math.floor(y);
  if(gy<0||gy>=map.length||gx<0||gx>=map[0].length) return '#';
  return map[gy][gx];
}
export function solid(ch){ return ch==='#'||ch==='G'||ch==='P'; }
