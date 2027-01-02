import {island,district} from './island.js?v=600';
// Escape the Hotel — denah hotel. # dinding, D pintu, E pintu masuk utama, G gerbang, P kolam, . lantai
export const VILLA = [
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
  "#........#####...........#",
  "####D#####...............#",
  "#........#...............#",
  "#........D.......#...#...#",
  "#........#.......#...D...#",
  "###########E##############",
  "#........................#",
  "#........................#",
  "#........................#",
  "############GG############",
];
export const MAP=island(VILLA);
// Pintu-pintu tambahan dibuat dari sel 'D' di denah; sel huruf = lantai berlabel ruangan.
export const ITEMS = [
  { id:'keris', ico:'🗡️', name:'Keris Pusaka', x:4.5, y:2.5, room:'Suite 207 Lantai 2', floor:2 },
  { id:'kemenyan', ico:'🪔', name:'Kemenyan', x:2.5, y:7.5, room:'Restoran', floor:1 },
  { id:'bunga', ico:'🌺', name:'Bunga Tujuh Rupa', x:16.5, y:3.5, room:'Kolam Renang', floor:1 },
];
// Lantai 2: Suite 207, kamar anak, balkon, ruang baca. S = lift.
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
  "#........D.............S.#",
  "#........#...............#",
  "####D#####...D######D#####",
  "#........#.......#.......#",
  "##########.......D.......#",
  "#................#.......#",
  "#................#.......#",
  "#................#.......#",
  "##########################",
];
import {decks,floors,props} from './tower.js';
export const rowsFor=f=>f===1?MAP:f===2?MAP2:decks[f];
export const STAIRS = { x:23.75, y:11.5 };
// Nama ruangan per zona (lantai 1 & 2)
export function roomName(floor,x,y){
  if(floor!==1&&floor!==2)return floors[floor];
  if(floor===1&&(y>=20||x>=26)) return district(x,y);
  if(floor===2){
    if(y>=14&&x>=18)return 'Ruang arsip';
    if(y>=14&&x>=10)return 'Galeri';
    if(y<6&&x<10) return '🛏️ Suite 207 · Lantai 2';
    if(y<6&&x<18) return '🪞 Suite 208 · Lantai 2';
    if(y<6) return '📚 Ruang Baca · Lantai 2';
    if(y<10&&x>=10) return '🌙 Balkon · Lantai 2';
    if(x<10) return '🛋️ Executive Lounge · Lantai 2';
    return 'Lantai 2';
  }
  if(y<6&&x<10) return '🕯️ Ruang Ritual';
  if(y<6&&x<18) return '🏊 Kolam Renang';
  if(y<6) return '🛏️ Deluxe 108';
  if(y<10&&x<10) return '🍽️ Restoran';
  if(y<10&&x<18) return '🛋️ Lounge';
  if(y<10) return '🚿 Spa';
  if(y>=11&&y<16&&x>=10&&x<13) return 'Resepsionis';
  if(y<16&&x<10) return '🎱 Ruang Billiard';
  if(y<16) return '🏛️ Lobi';
  if(x>=9&&x<15) return '🚪 Pintu Masuk · Parkiran';
  return '🚗 Parkiran Mobil';
}
export const BATTERIES = [ {x:22.5,y:2.5},{x:2.5,y:13.5},{x:22.5,y:17.5},{x:15.5,y:11.5} ];
export const WARDROBES = [ {x:23.5,y:6.5},{x:1.5,y:11.5},{x:20.5,y:13.5} ];
export const MIRROR = { x:21.5, y:4.5 };
export const POOL = { x:14.5, y:3.5 };
export const GATE = { x:12.5, y:18.6 };
export const ENTRANCE = { x:11.5, y:15.5 };
// Respawn tepat di depan pintu masuk utama, menghadap papan Welcome to Villa.
export const PHONE = {x:11.5,y:12.15};
export const START = { x:11.5, y:35.5, a:-Math.PI/2 };
// Mobil parkir di halaman gerbang (rect tabrakan, ringan): x,y pusat; w lebar, h panjang.
export const CARS = [
  {x:3.2,y:17.5,color:0xb03030},{x:6.2,y:17.5,color:0x2e6ad8},
  {x:17.8,y:17.5,color:0x7d8798},{x:21.2,y:17.5,color:0xb8b0a0},
];
export const WAYPOINTS = [
  {x:15.5,y:11.5},{x:12.5,y:7.5},{x:4.5,y:7.5},{x:12.5,y:2.5},
  {x:21.5,y:7.5},{x:21.5,y:2.5},{x:12.5,y:16.5},{x:4.5,y:13.5},{x:21.5,y:16.5},
];
export function tileAt(map,x,y){
  const gx=Math.floor(x), gy=Math.floor(y);
  if(gy<0||gy>=map.length||gx<0||gx>=map[0].length) return '#';
  return map[gy][gx];
}
export function solid(ch){ return ch==='T'||ch==='#'||ch==='G'||ch==='P'; }
// Jendela pada sel dinding (tekstur kaca bingkai bercahaya)
export const WINDOWS = {
  1: new Set(['11,0','14,0','16,0','25,2','25,3','0,7','0,12','25,12','11,19','15,19']),
  2: new Set(['4,0','13,0','21,0','25,7','0,11','25,16']),
};
// Furniture asset rumah (sprite CC0 Poly Haven via GitHub zuujis-cc0, lihat assets/LICENSES.md)
export const FURNITURE = [...props,
  {img:'bed',x:11.6,y:2.6,floor:2,size:1.4},
  {img:'cabinet',x:16.4,y:4.2,floor:2,size:1.65},
  {img:'plant',x:8.3,y:1.6,floor:2,size:1.4},
  {img:'sofa',x:15.5,y:11.6,floor:1,size:1.45},
  {img:'shelf',x:19.4,y:14.55,floor:2,size:1.5},
  {img:'shelf',x:22.8,y:14.55,floor:2,size:1.5},
  {img:'statue',x:14.5,y:16.5,floor:2,size:1.35},
  {img:'plant',x:16.5,y:18,floor:2,size:1.3},
  {img:'coffeetable',x:11.5,y:12.15,floor:1,size:1.1},
  {img:'plant',x:10.35,y:11.42,floor:1,size:1.2},
  {img:'shelf',x:15.4,y:10.35,floor:1,size:1.5},
  {img:'sofa',x:18.9,y:10.7,floor:1,size:1.3},
  {img:'plant',x:16.5,y:14.4,floor:1,size:1.1},
  {img:'cabinet',x:1.4,y:9.6,floor:1,size:1.7},
  {img:'rockingchair',x:7.3,y:3.1,floor:2,size:1.1},
  {img:'sofa',x:13.5,y:7.3,floor:1,size:1.15},{img:'coffeetable',x:13.5,y:8.6,floor:1,size:.7},
  {img:'rockingchair',x:16.5,y:8.5,floor:1,size:.95},{img:'dining',x:5.6,y:7.5,floor:1,size:1.1},
  {img:'billiard',x:4.5,y:12.5,floor:1,size:1.25},{img:'bed',x:21.5,y:2.6,floor:1,size:1.2},
  {img:'shelf',x:2.5,y:2.5,floor:1,size:1.05},{img:'statue',x:11.3,y:2.5,floor:1,size:1.1},
  {img:'planter',x:16.6,y:2.5,floor:1,size:.8},{img:'tree',x:11.3,y:4.5,floor:1,size:1.2},
  {img:'plant',x:18.5,y:11.5,floor:1,size:.85},{img:'catstatue',x:9.3,y:16.5,floor:1,size:.9},
  {img:'statue',x:14.9,y:16.5,floor:1,size:1.1},{img:'sofa',x:18.5,y:14.5,floor:1,size:1.1},
  {img:'bed',x:4.5,y:3.8,floor:2,size:1.25},{img:'mirror',x:13.5,y:2.5,floor:2,size:1.05},
  {img:'shelf',x:21.5,y:2.5,floor:2,size:1.05},{img:'sofa',x:4.5,y:11.5,floor:2,size:1.15},
  {img:'rockingchair',x:16.5,y:7.5,floor:2,size:.95},{img:'cabinet',x:2.5,y:7.5,floor:2,size:1.1},
  {img:'dining',x:21.5,y:16.5,floor:2,size:1.05},
];

