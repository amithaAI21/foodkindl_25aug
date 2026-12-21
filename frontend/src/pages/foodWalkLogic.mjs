// Pure Food Walk planning/navigation logic. Distances are metres, not route percentages.
export const RETURN_RADIUS = 500;
export const ROUTE_CORRIDOR_METRES = 500;
export const MAX_STOPS = 4;
const rad = Math.PI / 180;
export function pointOf(p) {
  const a = p?.latitude ?? p?.lat, b = p?.longitude ?? p?.lng;
  if (a == null || b == null || a === '' || b === '') return null;
  const lat = Number(a), lng = Number(b);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? {lat,lng} : null;
}
export function metres(a,b) {
  if (!a || !b) return Infinity;
  const h = Math.sin((a.lat-b.lat)*rad/2)**2 + Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2;
  return 12742000*Math.asin(Math.min(1,Math.sqrt(h)));
}
// Backend route.coordinates is GeoJSON [lng, lat].
export function routePath(coords) {
  return (Array.isArray(coords) ? coords : []).map(p => Array.isArray(p) ? pointOf({lat:p[1],lng:p[0]}) : pointOf(p)).filter(Boolean);
}
export function projectOnRoute(p, path, previous = null) {
  if (!p || path.length < 2) return null;
  let accumulated=0, best=null;
  const scale=111320*Math.cos(p.lat*rad);
  for(let i=0;i<path.length-1;i++){
    const a=path[i], b=path[i+1], length=metres(a,b);
    if (!length || !Number.isFinite(length)) continue;
    const x=(a.lng-p.lng)*scale, y=(a.lat-p.lat)*111320;
    const dx=(b.lng-a.lng)*scale,dy=(b.lat-a.lat)*111320;
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy)));
    const distance=Math.hypot(x+t*dx,y+t*dy), along=accumulated+t*length;
    // Prefer the last known road segment at ambiguous crossings, not a distant loop.
    const score=distance+(previous==null ? 0 : Math.min(100,Math.max(0,Math.abs(along-previous)-200)*0.1));
    if(!best || score<best.score) best={distance,along,score};
    accumulated+=length;
  }
  if(best) best.total=accumulated;
  return best;
}
// A restaurant must be near a segment of the actual displayed BASE route,
// not merely inside its bounding box or near a search point. Overwrite stale
// backend distance and progress metadata with geometry-derived values.
// This is straight-line distance to the road polyline, not road detour length.
export function filterAlongRoute(places, coordinates, maxMetres = ROUTE_CORRIDOR_METRES) {
  const path = routePath(coordinates);
  if (path.length < 2 || !Array.isArray(places) || !Number.isFinite(maxMetres) || maxMetres < 0) return [];
  return places.flatMap(place => {
    if (!place || place.id == null) return [];
    const point = pointOf(place);
    const projected = projectOnRoute(point, path);
    if (!projected || projected.total <= 0 || projected.distance > maxMetres) return [];
    return [{
      ...place,
      route_distance_m: projected.distance,
      distance_from_route_km: projected.distance / 1000,
      route_progress: Math.max(0, Math.min(100, projected.along / projected.total * 100)),
    }];
  }).sort((a,b) => a.route_progress - b.route_progress);
}

const key=p=>String(p.id);
const number=(v, fallback=Infinity)=>v==null||String(v).trim()===''||!Number.isFinite(Number(v))?fallback:Number(v);
const order=p=>number(p.route_progress,0);
const knownCost=p=>number(p.estimated_cost);
const match=(p,wish)=>p.matches_food_wish===true || (wish && [p.name,p.category,p.cuisine].filter(Boolean).join(' ').toLowerCase().includes(wish.trim().toLowerCase()));
export function recommendStops(places, {wish='',restaurantQuery='',style='single',budget=1000,onlyOpen=false,duration=0}={}) {
  if(style==='browse') return [];
  const options=places.filter(p=>p?.id!=null && (!onlyOpen||p.open_now===true) && p.open_now!==false && pointOf(p));
  const ranked=(items,target=35)=>[...items].sort((a,b)=>{
    const score=p=> Math.abs(order(p)-target)*0.25+Math.min(number(p.distance_from_route_km,5),5)*20-Number(p.rating||0)*2;
    return score(a)-score(b);
  });
  let remaining=Number(budget), chosen=[];
  const add=(p,explicit=false)=>{
    if(!p||chosen.some(s=>key(s)===key(p))||chosen.length>=MAX_STOPS)return false;
    const c=knownCost(p);
    if(!explicit && (!Number.isFinite(c)||c<0||c>remaining))return false;
    if(Number.isFinite(c)&&c>=0) remaining-=c;
    chosen.push(p);return true;
  };
  if(restaurantQuery.trim()) add(ranked(options.filter(p=>p.is_requested_stop===true))[0],true);
  const craving=wish.trim();
  if(craving && !chosen.some(p=>match(p,craving))) {
    for(const p of ranked(options.filter(p=>match(p,craving)))) if(add(p))break;
  }
  // A craving means one match by default, never four mandatory coffees.
  if(style==='trail'){
    for(const target of [15,50,85]){
      const candidates=craving?options.filter(p=>match(p,craving)):options;
      if(chosen.length>=3)break;
      for(const p of ranked(candidates,target)) if(add(p))break;
    }
  } else if(!craving && !chosen.length){
    for(const p of ranked(options)) if(add(p))break;
  }
  return chosen.sort((a,b)=>order(a)-order(b));
}
// Update ONLY selected stops, using the original route, not the detour polyline.
// No distance-only skipping: faraway restaurants ahead are always retained.
export function observeStops({live,path,stops,statuses={},observations={},previousAlong=null,returnId=null,activeId=null}) {
  const next={...statuses}, counts={...observations};
  const accuracy=Number(live?.accuracy);
  if(!live || !Number.isFinite(accuracy) || accuracy<0 || accuracy>80) return {statuses:next,observations:counts,along:previousAlong};
  const current=projectOnRoute(live,path,previousAlong);
  const nearBase=current && current.distance<=Math.max(100,accuracy+35);
  for(const stop of stops){
    const id=key(stop), state=next[id]||'pending', point=pointOf(stop), distance=metres(live,point);
    if(!point || ['visited','skipped'].includes(state)) continue;
    if(state==='passed' && distance-accuracy>RETURN_RADIUS){next[id]='skipped'; delete counts[id]; continue;}
    if(state==='passed') continue;
    const projected=projectOnRoute(point,path);
    const behind=nearBase && projected && current.along-projected.along>Math.max(80,accuracy*2);
    const passed=behind && distance>60;
    // Require two good fixes to avoid permanently skipping a stop on GPS jitter.
    const kind=(activeId===null||id===String(activeId))&&accuracy<=35&&distance<=45?'arrival':passed?'pass':'';
    if(!kind){delete counts[id]; continue;}
    // An explicitly requested return stays active while within the return radius.
    if(kind==='pass' && returnId===id && distance-accuracy<=RETURN_RADIUS){delete counts[id];continue;}
    const prior=counts[id];
    if(prior?.kind===kind && live.timestamp!=null && prior.timestamp===live.timestamp)continue;
    counts[id]={kind,count:prior?.kind===kind?prior.count+1:1,timestamp:live.timestamp};
    if(counts[id].count>=2){
      next[id]=kind==='arrival'?'visited':distance-accuracy>RETURN_RADIUS?'skipped':'passed';
      delete counts[id];
    }
  }
  return {statuses:next,observations:counts,along:nearBase?current.along:previousAlong};
}

// User-facing travel time: always express long journeys as hours + minutes.
export function formatTravelTime(minutes) {
  if (minutes == null || minutes === '' || !Number.isFinite(Number(minutes)) || Number(minutes) < 0) return 'Unavailable';
  const m=Math.round(Number(minutes)), h=Math.floor(m/60), remainder=m%60;
  return h ? h+' hr'+(h===1?'':'s')+(remainder?' '+remainder+' min':'') : m+' min';
}
export function mapsTravelMode(mode) {
  return ({walk:'walking',walking:'walking',bike:'two-wheeler',motorbike:'two-wheeler',motorcycle:'two-wheeler',scooter:'two-wheeler','two-wheeler':'two-wheeler',two_wheeler:'two-wheeler',bicycle:'bicycling',cycling:'bicycling',bicycling:'bicycling',drive:'driving',driving:'driving',car:'driving'})[String(mode||'').toLowerCase()] || 'walking';
}
export function mapsPosition(p) {
  if (typeof p==='string') return p.trim();
  const point=pointOf(p);
  return point ? point.lat+','+point.lng : String(p?.name||p?.address||'').trim();
}
export function googleDirectionsUrl({origin,destination,waypoints=[],mode,navigation=false}={}) {
  const target=mapsPosition(destination);
  if (!target) return '';
  const params=new URLSearchParams({api:'1',destination:target,travelmode:mapsTravelMode(mode)});
  const from=mapsPosition(origin);
  if(from) params.set('origin',from);
  const stops=waypoints.map(mapsPosition).filter(Boolean);
  if(stops.length)params.set('waypoints',stops.join('|'));
  if(navigation)params.set('dir_action','navigate');
  return 'https://www.google.com/maps/dir/?'+params.toString();
}
// Four selected stops need two portable browser links because mobile browsers
// support three intermediate waypoints. The second leg starts at stop four.
export function googleRouteParts({origin,destination,stops=[],mode}={}) {
  const valid=stops.filter(p=>mapsPosition(p));
  if(valid.length<=3) return [{label:'Open route with all stops',url:googleDirectionsUrl({origin,destination,waypoints:valid,mode})}];
  const breakAt=valid[3];
  return [
    {label:'Google Maps · Part 1 (to stop 4)',url:googleDirectionsUrl({origin,destination:breakAt,waypoints:valid.slice(0,3),mode})},
    {label:'Google Maps · Part 2 (to destination)',url:googleDirectionsUrl({origin:breakAt,destination,waypoints:valid.slice(4),mode})}
  ];
}

function decodePolyline(encoded) {
  if (!encoded || typeof encoded !== "string") return [];

  const points = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  try {
    while (index < encoded.length) {
      let result = 0;
      let shift = 0;
      let byte;

      do {
        if (index >= encoded.length) return [];
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);

      latitude += result & 1 ? ~(result >> 1) : result >> 1;

      result = 0;
      shift = 0;

      do {
        if (index >= encoded.length) return [];
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);

      longitude += result & 1 ? ~(result >> 1) : result >> 1;

      points.push({
        lat: latitude / 1e5,
        lng: longitude / 1e5,
      });
    }

    return points;
  } catch {
    return [];
  }
}

export function extractRoutePoints(route) {
  const geojson =
    route?.polyline?.geoJsonLinestring?.coordinates ||
    route?.polyline?.geoJsonLineString?.coordinates ||
    route?.geoJsonLinestring?.coordinates;

  if (Array.isArray(geojson) && geojson.length) {
    return geojson
      .map((point) => ({
        lat: Number(point[1]),
        lng: Number(point[0]),
      }))
      .filter(
        (point) =>
          Number.isFinite(point.lat) &&
          Number.isFinite(point.lng)
      );
  }

  const encoded =
    route?.polyline?.encodedPolyline ||
    route?.encodedPolyline;

  return decodePolyline(encoded);
}


export function backendTravelMode(mode) {
  const v=mapsTravelMode(mode);
  return v==='two-wheeler'?'TWO_WHEELER':v==='driving'?'DRIVE':v==='bicycling'?'DRIVE':'WALK';
}

// One source of truth for page bounds. Filtering is always done before slicing.
export const RESTAURANTS_PER_PAGE = 10;
export function paginateRestaurants(places, requestedPage = 1) {
  const list = Array.isArray(places) ? places : [];
  const total = list.length;
  const pageCount = Math.max(1, Math.ceil(total / RESTAURANTS_PER_PAGE));
  const page = Math.max(1, Math.min(pageCount, Number.isFinite(Number(requestedPage)) ? Math.floor(Number(requestedPage)) : 1));
  const offset = (page - 1) * RESTAURANTS_PER_PAGE;
  const items = list.slice(offset, offset + RESTAURANTS_PER_PAGE);
  return {items,page,pageCount,total,first:total ? offset+1 : 0,last:offset+items.length};
}

export function cravingMatches(place, wish) {
  const q = String(wish || '').toLowerCase().trim();
  if (!q) return true;
  if (place?.matches_food_wish === true) return true;
  const terms = [place?.name,place?.category,place?.cuisine,place?.description,place?.types,place?.food_types]
    .filter(Boolean).join(' ').toLowerCase();
  const aliases = {coffee:['coffee','cafe','café'],shawarma:['shawarma','shwarma','shawerma'],dosa:['dosa'],biryani:['biryani','biriyani'],pizza:['pizza','pizzeria']};
  return (aliases[q] || [q]).some(word => terms.includes(word));
}

// Nearby search uses a different rule from a route corridor.
export const NEARBY_RADIUS_METRES = 3000;
export function filterNearby(places, center, radius = NEARBY_RADIUS_METRES) {
  if (!center || !Array.isArray(places)) return [];
  const seen = new Set();
  return places.flatMap(place => {
    if (!place || place.id == null || seen.has(String(place.id))) return [];
    const point = pointOf(place);
    const distance = metres(center,point);
    if (!Number.isFinite(distance) || distance > radius) return [];
    seen.add(String(place.id));
    return [{...place,nearby_distance_m:distance}];
  }).sort((a,b)=>a.nearby_distance_m-b.nearby_distance_m);
}
