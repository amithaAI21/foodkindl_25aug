import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJourney, changeStatus, undoStatus, nextStop, progress, serialise, parseSaved, fallbackOrigin, distanceToRoute, point, TTL } from '../frontend/foodWalkJourneyState.mjs';
const now=1000000;
const p=(id,name,lat)=>({id,name,latitude:lat,longitude:77.6,photo_url:'https://example.org/photo',phone:'123'});
const make=()=>createJourney({start:{name:'Start',latitude:12.96,longitude:77.58},end:{name:'End',latitude:12.99,longitude:77.6},
 selected:[p('google-first','Amore Cake Boutique',12.97),p('google-second','Stop 2',12.98),p('foodkindl-3','Stop 3',12.985)],travelMode:'walking'},now);
test('initial order, then visited first advances to second',()=>{
 let j=make();assert.equal(nextStop(j).id,'google-first');
 j=changeStatus(j,'google-first','visited');
 assert.equal(nextStop(j).id,'google-second');assert.equal(fallbackOrigin(j).name,'Amore Cake Boutique');
 assert.deepEqual(progress(j),{visited:1,skipped:0,pending:2,total:3});
});
test('skip first advances without treating skipped stop as visited, then visit second and third',()=>{
 let j=changeStatus(make(),'google-first','skipped');
 assert.equal(nextStop(j).id,'google-second');assert.equal(fallbackOrigin(j).name,'Start');
 j=changeStatus(j,'google-second','visited');assert.equal(nextStop(j).id,'foodkindl-3');
 j=changeStatus(j,'foodkindl-3','visited');assert.equal(nextStop(j),null);
 assert.deepEqual(progress(j),{visited:2,skipped:1,pending:0,total:3});
});
test('undo restores the previous target and progress',()=>{
 let j=changeStatus(changeStatus(make(),'google-first','visited'),'google-second','skipped');
 assert.equal(nextStop(j).id,'foodkindl-3');j=undoStatus(j);assert.equal(nextStop(j).id,'google-second');
 j=undoStatus(j);assert.equal(nextStop(j).id,'google-first');assert.equal(j.history.length,0);
});
test('out-of-order confirmation leaves earlier pending stop active',()=>{
 const j=changeStatus(make(),'google-second','visited');assert.equal(nextStop(j).id,'google-first');
});
test('saved guest data excludes sensitive and cached fields; undo history restores; expiry',()=>{
 const j=changeStatus(make(),'google-first','skipped'), raw=serialise(j);
 for (const s of ['Amore','photo_url','phone','longitude":77.6,"name"','polyline','gps'])assert.ok(!raw.includes(s));
 const saved=parseSaved(raw,now+1000);assert.equal(saved.status['google-first'],'skipped');
 assert.equal(nextStop(saved).id,'google-second');assert.equal(undoStatus(saved).status['google-first'],'pending');
 assert.equal(parseSaved(raw,now+TTL),null);
});
test('reject invalid storage, coordinates and duplicate/unsupported transitions',()=>{
 const j=make();assert.equal(parseSaved('garbage',now),null);
 const x=JSON.parse(serialise(j));x.status['google-first']='visited';assert.equal(parseSaved(JSON.stringify(x),now),null);
 assert.equal(point({latitude:null,longitude:1}),null);assert.equal(point({latitude:100,longitude:1}),null);
 assert.equal(changeStatus(j,'unknown','visited'),j);
 const v=changeStatus(j,'google-first','visited');assert.equal(changeStatus(v,'google-first','skipped'),v);
});
test('off-route detection',()=>{
 const line=[[77.6,12.97],[77.6,12.98]];
 assert.ok(distanceToRoute({latitude:12.975,longitude:77.6},line)<1);
 assert.ok(distanceToRoute({latitude:12.975,longitude:77.61},line)>500);
});
