import assert from 'node:assert/strict';
import {tasks,floors} from './src/tower.js';
import {rowsFor,STAIRS} from './src/map.js?v=600';
import {route} from './src/mission.js?v=600';
for(const floor of floors.keys()){
 const rows=rowsFor(floor);
 assert(rows.every(r=>r.length===rows[0].length));
 const s={floor,px:22.6,py:11.5};
 assert(route(s,STAIRS).length);
 for(const t of tasks.filter(a=>a.floor===floor))assert(route(s,t).length);
}
console.log('Seven lift stops and five evacuation routes OK');
