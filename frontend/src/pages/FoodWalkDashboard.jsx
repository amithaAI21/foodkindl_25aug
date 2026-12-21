import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import ShareExperience from '../components/ShareExperience';
import GoogleFoodWalkMap from './ResponsiveFoodWalkMap';
import { recommendStops, MAX_STOPS, formatTravelTime, googleDirectionsUrl, googleRouteParts, pointOf, routePath, extractRoutePoints, backendTravelMode, filterAlongRoute, ROUTE_CORRIDOR_METRES, paginateRestaurants, cravingMatches, filterNearby, NEARBY_RADIUS_METRES } from './foodWalkLogic.mjs';
import './FoodWalkDashboard.css';
import './FoodWalkResponsive.css';
import './FoodWalkDiscover.css';

const EMPTY_ROUTE = [];
const MODES = [
  { value: 'walking', label: 'Walk', icon: '🚶', mapsMode: 'walking' },
  { value: 'bike', label: 'Motorbike', icon: '🏍', mapsMode: 'two-wheeler' },
  { value: 'car', label: 'Car', icon: '🚗', mapsMode: 'driving' },
];
const CRAVINGS = [
  ['Shawarma','🥙'], ['Biryani','🍛'], ['Dosa','🥞'], ['Coffee','☕'], ['Pizza','🍕'],
];
const EMPTY_PLACES = [];
const nearbyPoint = p => pointOf(p) || pointOf({lat:p?.latitude??p?.lat, lng:p?.lon});
const locationName = p => String(p?.display_name || p?.label || p?.name || '');
const money = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const short = s => String(s || '').split(',')[0];
const keyOf = p => String(p.id);
const progress = p => Number(p.route_progress ?? 0);
const detour = p => p.distance_from_route_km != null ? Number(p.distance_from_route_km) : Infinity;
const validCost = p => p.estimated_cost != null && String(p.estimated_cost).trim() !== '' && Number.isFinite(Number(p.estimated_cost)) && Number(p.estimated_cost) >= 0;
const cost = p => validCost(p) ? Number(p.estimated_cost) : 0;
const openOnly = list => list.filter(p => p.open_now === true);
const withIds = list => (Array.isArray(list) ? list : []).filter(p => p && p.id != null);
const sorted = list => [...list].sort((a, b) => progress(a) - progress(b));

function routePlaces(data) {
  const places = new Map();
  for (const p of [...withIds(data?.places), ...withIds(data?.other_places), ...withIds(data?.recommended_stops)]) {
    const previous = places.get(keyOf(p)) || {};
    places.set(keyOf(p), { ...previous, ...p, near_start: Boolean(previous.near_start || p.near_start) });
  }
  return filterAlongRoute([...places.values()], data?.route?.coordinates);
}
function LocationInput({ label, value, onChange, suggestions, onChoose, placeholder, disabled, gpsButton, useGps, gpsLoading = false, onClearGps }) {
  const id = label === 'Destination' ? 'fwd-end' : 'fwd-start';
  return <div className="fwc-search-field fwc-location-field">
    <label htmlFor={id}>{label}</label>
    <div className="fwc-location-entry">
      {label === 'Destination'
        ? <span className="fwc-field-symbol" aria-hidden="true">⚑</span>
        : <span className="fwc-location-pin" aria-hidden="true"/>}
      <input id={id} value={useGps ? 'Current location' : value} disabled={disabled || useGps}
        onChange={e => onChange(e.target.value)} autoComplete="off" placeholder={placeholder} required={!useGps}/>
    </div>
    {gpsButton && <div className="fwc-gps-actions">
      <button className={'fwc-current-location-button'+(useGps?' is-located':'')+(gpsLoading?' is-locating':'')} type="button" onClick={gpsButton}
        disabled={disabled || gpsLoading} aria-busy={gpsLoading} title={useGps?'Refresh your GPS position':'Use your GPS position'}>
        <span className="fwc-gps-icon" aria-hidden="true"/>
        <span className="fwc-gps-label">{gpsLoading ? 'Finding location…' : useGps ? 'Refresh current location' : 'Use current location'}</span>
      </button>
      {useGps && <button className="fwc-manual-location-button" type="button" onClick={onClearGps} disabled={disabled || gpsLoading}>Enter manually</button>}
    </div>}
    {!!suggestions.length && !useGps && <div className="fwc-suggestions" aria-label={label + ' suggestions'}>
      {suggestions.map((item, i) => <button key={item.id ?? i} type="button" onClick={() => onChoose(item)}>{locationName(item)}</button>)}
    </div>}
  </div>;
}
function useLocationSuggestions(query, enabled) {
  const [suggestions, setSuggestions] = useState([]);
  useEffect(() => {
    setSuggestions([]);
    if (!enabled || query.trim().length < 3) return undefined;
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const r = await api.get('/foodwalk/location-suggestions/', { params: { q: query } });
        if (alive) setSuggestions(Array.isArray(r.data) ? r.data : []);
      } catch { if (alive) setSuggestions([]); }
    }, 450);
    return () => { alive = false; clearTimeout(timer); };
  }, [query, enabled]);
  return suggestions;
}
function formatDistance(metres) {
  return Number.isFinite(metres) ? metres < 1000 ? Math.round(metres) + ' m' : (metres/1000).toFixed(1) + ' km' : 'Distance unavailable';
}
function knownDietMatch(p, diet) {
  if(diet === 'all') return true;
  const text = [p.food_type,p.dietary_preference,p.category,p.cuisine].filter(Boolean).join(' ').toLowerCase();
  const vegetarian = p.is_vegetarian === true || p.vegetarian === true || /pure veg|vegetarian|\bveg\b/.test(text) && !/non[- ]?veg/.test(text);
  return diet === 'veg' ? vegetarian : p.is_vegetarian === false || /non[- ]?veg|chicken|meat|seafood/.test(text);
}
function PlaceCard({p, number, chosen, recommended, canAdd, onToggle, onPreview, near, wish, focused}) {
  const [photoFailed,setPhotoFailed] = useState(false);
  const photo=p.photo_url||p.image_url||p.photoUrl;
  useEffect(()=>setPhotoFailed(false),[photo]);
  const distance=near?p.nearby_distance_m:p.route_distance_m;
  return <article className={'fwc-card'+(chosen?' is-chosen':'')+(focused?' is-focused':'')}>
    <div className="fwc-card-image">
      {photo&&!photoFailed ? <img src={photo} alt={p.name} loading="lazy" onError={()=>setPhotoFailed(true)}/> :
        <div className="fwc-no-photo" aria-label="Photo unavailable"><span aria-hidden="true">🍽</span></div>}
    </div>
    <div className="fwc-card-info">
      <h3><span className="fwc-card-number">{number}.</span> {p.name || 'Restaurant'}</h3>
      <p className="fwc-card-meta">
        {p.rating!=null&&<span>★ {p.rating}</span>}
        <span>{formatDistance(distance)}{Number.isFinite(distance)?near?' away':' from route':''}</span>
        <span>{validCost(p)?'~'+money(cost(p))+' / person':'Price unknown'}</span>
      </p>
      <p className="fwc-card-status">
        <span className={p.open_now===true?'fwc-open':p.open_now===false?'fwc-closed':'fwc-muted'}>{p.open_now===true?'Open now':p.open_now===false?'Closed':'Hours unknown'}</span>
        {chosen?<span className="fwc-open">· Selected</span>:wish&&cravingMatches(p,wish)?<span className="fwc-open">· Craving match</span>:recommended?<span>· Recommended</span>:null}
      </p>
      {p.address&&<p className="fwc-card-address" title={p.address}>{p.address}</p>}
    </div>
    <div className="fwc-card-actions">
      <button type="button" className="fwc-outline" onClick={()=>onPreview(p)}>View stop</button>
      {canAdd&&<button type="button" className={chosen?'fwc-outline fwc-added':'fwc-add'} onClick={()=>onToggle(p)}>{chosen?'✓ Remove':'+ Add stop'}</button>}
    </div>
  </article>;
}
function Pagination({pageInfo,onChange}) {
  return <nav className="fwc-pagination" aria-label="Restaurant pages">
    <button type="button" aria-label="Previous restaurant page" disabled={pageInfo.page<=1} onClick={()=>onChange(pageInfo.page-1)}>‹</button>
    <span><b>{pageInfo.page}</b> / {pageInfo.pageCount}</span>
    <button type="button" aria-label="Next restaurant page" disabled={pageInfo.page>=pageInfo.pageCount} onClick={()=>onChange(pageInfo.page+1)}>›</button>
  </nav>;
}

export default function FoodWalk() {
  const navigate = useNavigate();
  const [start, setStart] = useState('Indiranagar, Bengaluru');
  const [end, setEnd] = useState('Whitefield, Bengaluru');
  const [editingStart, setEditingStart] = useState(false);
  const [editingEnd, setEditingEnd] = useState(false);
  const [gps, setGps] = useState(null);
  const [useGps, setUseGps] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsWarning, setGpsWarning] = useState('');
  const gpsWatch = useRef(null);
  const gpsTimer = useRef(null);
  const bestGps = useRef(null);
  const gpsToken = useRef(0);
  const mounted = useRef(true);
  const [startPreview, setStartPreview] = useState(null);
  const [searchKind,setSearchKind] = useState('route');
  const [nearResult,setNearResult] = useState(null);
  const [resultPage,setResultPage] = useState(1);
  const [mode, setMode] = useState('walking');
  const [routeOptions, setRouteOptions] = useState({});
  const [selectedByMode, setSelectedByMode] = useState({});
  const [diet, setDiet] = useState('all');
  const [budget, setBudget] = useState(1000);
  const [meal, setMeal] = useState('');
  const [style, setStyle] = useState('single');
  const [wish, setWish] = useState('');
  const [restaurantQuery, setRestaurantQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pendingModes,setPendingModes]=useState([]);
  const [itinerary,setItinerary]=useState(null);
  const [previewBusy,setPreviewBusy]=useState(false);
  const [itineraryError,setItineraryError]=useState('');
  const searchRequest=useRef(null);
  const itineraryRequest=useRef(null);
  const resultsRef=useRef(null);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [focusedId, setFocusedId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [browse, setBrowse] = useState('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sortBy, setSortBy] = useState('detour');
  const mapRef = useRef(null);
  const formRef = useRef(null);

  const data = routeOptions[mode] || null;
  const accessToken = localStorage.getItem('foodkindl_access') ||
    localStorage.getItem('access') || localStorage.getItem('access_token') || '';
  const [reviewEligible, setReviewEligible] = useState(false);

  useEffect(() => {
    setReviewEligible(false);
    if (!data || !accessToken) return;
    const controller = new AbortController();
    api.get('/testimonials/eligibility/', { signal: controller.signal })
      .then(({ data: eligibility }) => {
        if (!controller.signal.aborted) {
          setReviewEligible(Array.isArray(eligibility?.completed_features) &&
            eligibility.completed_features.includes('food_walk'));
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) console.error('Food Walk review eligibility:', error);
      });
    return () => controller.abort();
  }, [data, accessToken]);
  const activeMode = mode;
  const startSuggestions = useLocationSuggestions(start, editingStart && !useGps && !loading);
  const endSuggestions = useLocationSuggestions(end, editingEnd && !loading);
  const places = useMemo(() => data ? (data.route_places ?? routePlaces(data)) : nearResult?.places || EMPTY_PLACES, [data,nearResult]);
  const visiblePlaces = useMemo(() => {
    let result = onlyOpen ? openOnly(places) : places;
    if (searchKind === 'near') {
      result = result.filter(p=>knownDietMatch(p,diet)&&(!validCost(p)||cost(p)<=budget));
    }
    return result;
  }, [places,onlyOpen,searchKind,diet,budget]);
  const selected = useMemo(() => {
    const current = new Map(places.map(p => [keyOf(p), p]));
    const stops = (selectedByMode[mode] || []).map(p => current.get(keyOf(p))).filter(Boolean);
    // Preserve a user's choices if they temporarily hide closed places.
    return sorted(onlyOpen ? openOnly(stops) : stops);
  }, [selectedByMode, mode, onlyOpen, places]);
  const selectedKey = selected.map(keyOf).join("|");
  useEffect(()=>{
    itineraryRequest.current?.abort(); itineraryRequest.current=null;
    setItinerary(null);setPreviewBusy(false);setItineraryError('');
  },[data,selectedKey,mode]);
  const total = selected.reduce((sum, p) => sum + cost(p), 0);
  const hasUnknownCost = selected.some(p => !validCost(p));
  const hiddenCount = Math.max(0, (selectedByMode[mode] || []).length - selected.length);
  const recommendedIds = useMemo(() => new Set(withIds(data?.recommended_stops).map(keyOf)), [data]);
  function resetRoutes() {
    searchRequest.current?.abort(); searchRequest.current=null;
    itineraryRequest.current?.abort();itineraryRequest.current=null;
    setPendingModes([]); setLoading(false);setPreviewBusy(false);setItinerary(null);setItineraryError('');
    setRouteOptions({}); setSelectedByMode({}); setNearResult(null); setResultPage(1); setFocusedId(null); setPreview(null); setWarning(''); setError('');
    setBrowse('all'); setSearch(''); setCategory('all');
  }
  function stopGpsSearch() {
    gpsToken.current++;
    if (gpsWatch.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(gpsWatch.current);
    if (gpsTimer.current !== null) window.clearTimeout(gpsTimer.current);
    gpsWatch.current = null; gpsTimer.current = null;
    if (mounted.current) setGpsLoading(false);
  }
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; stopGpsSearch(); searchRequest.current?.abort(); itineraryRequest.current?.abort(); };
  }, []);
  function useMyLocation() {
    if (!navigator.geolocation) { setGpsWarning('Location is unavailable. Open FoodKindl over HTTPS or localhost, or enter your starting point manually.'); return; }
    stopGpsSearch();
    const token = gpsToken.current;
    bestGps.current = null;
    setGpsWarning(''); setError(''); setGpsLoading(true);
    const accept = p => {
      if (!mounted.current || token !== gpsToken.current) return;
      stopGpsSearch(); resetRoutes();
      setGps(p); setStartPreview(p); setUseGps(true); setEditingStart(false);
      setGpsWarning(p.accuracy > 100 ? 'Your device estimates this location within ±' + Math.round(p.accuracy) + ' m. Retry GPS or enter a more accurate starting point.' : '');
    };
    const finish = message => {
      if (!mounted.current || token !== gpsToken.current) return;
      if (bestGps.current) accept(bestGps.current);
      else { stopGpsSearch(); setGpsWarning(message); }
    };
    try {
      gpsWatch.current = navigator.geolocation.watchPosition(({ coords }) => {
        if (token !== gpsToken.current || !mounted.current) return;
        const p = { latitude: Number(coords.latitude), longitude: Number(coords.longitude), accuracy: Number(coords.accuracy) };
        if (![p.latitude, p.longitude, p.accuracy].every(Number.isFinite)) return;
        if (p.accuracy < (bestGps.current?.accuracy ?? Infinity)) bestGps.current = p;
        if (p.accuracy <= 75) accept(p);
      }, e => finish(e.code === 1 ? 'Location permission denied. Allow location or enter your start manually.' : 'GPS unavailable. Enter your start manually or try again.'),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
      gpsTimer.current = window.setTimeout(() => finish('No GPS position available. Please try again.'), 12000);
    } catch { finish('Location could not be accessed. Enter your starting point manually.'); }
  }
  function changePreference(setter, value) {
    setter(value);
    if (data || nearResult) resetRoutes();
  }
  function chooseCraving(value) {
    setMeal('');setWish(value);
    if (data || nearResult) resetRoutes();
  }
  function changeSearchKind(kind) {
    if(kind===searchKind)return;
    resetRoutes();setSearchKind(kind);setSortBy('detour');
  }
  async function buildNearby() {
    if(!useGps&&!start.trim()){setError('Enter an area or use your current location.');return;}
    resetRoutes();setLoading(true);setEditingStart(false);setEditingEnd(false);
    const controller=new AbortController();searchRequest.current=controller;
    const alive=()=>mounted.current&&searchRequest.current===controller&&!controller.signal.aborted;
    try {
      let point=nearbyPoint(useGps?gps:startPreview);
      let label=useGps?'Your location':start.trim();
      if(!point){
        const response=await api.get('/foodwalk/location-suggestions/',{params:{q:start.trim()},signal:controller.signal,timeout:15000});
        if(!alive())return;
        const candidates=Array.isArray(response.data)?response.data.filter(p=>nearbyPoint(p)):[];
        const exact=candidates.find(p=>locationName(p).toLowerCase().trim()===start.toLowerCase().trim());
        const match=exact||(candidates.length===1?candidates[0]:null);
        if(!match){setEditingStart(true);throw new Error('Select your area from the location suggestions, or use GPS.');}
        point=nearbyPoint(match);label=locationName(match)||label;setStartPreview(match);
      }
      const response=await api.get('/foodwalk/nearby-restaurants/',{params:{
        latitude:point.lat,longitude:point.lng,food_wish:wish.trim(),
        food_type:diet,budget_per_person:Number(budget)
      },signal:controller.signal,timeout:25000});
      if(!alive())return;
      if(response.data?.error)throw new Error(response.data.error);
      const candidates=Array.isArray(response.data)?response.data:response.data?.places;
      if(!Array.isArray(candidates))throw new Error('The nearby search did not return restaurant results.');
      const eligible=filterNearby(candidates,point);
      setNearResult({places:eligible,point,label});
      setBrowse(wish.trim()?'craving':'all');setResultPage(1);
    }catch(error){
      if(alive())setError(error.response?.data?.error||error.message||'Nearby restaurants could not be loaded.');
    }finally{if(alive())setLoading(false);}
  }
  async function build(e) {
    e.preventDefault();
    if (loading || gpsLoading) return;
    if(searchKind==='near'){await buildNearby();return;}
    if ((!useGps && !start.trim()) || !end.trim()) { setError('Enter a starting point and destination.'); return; }
    const origin = useGps && gps ? gps.latitude + ',' + gps.longitude : start.trim();
    setEditingStart(false);setEditingEnd(false);
    resetRoutes(); setLoading(true);
    const controller=new AbortController();
    searchRequest.current=controller;
    const requested=mode;
    setPendingModes(MODES.map(m=>m.value));
    const alive=()=>mounted.current && searchRequest.current===controller && !controller.signal.aborted;
    const failures=[];
    let published=false;
    const loadMode=async m=>{
      try {
        const response=await api.post('/foodwalk/build-food-walk/', {
          start:origin,end:end.trim(),travel_mode:m.value,budget_per_person:Number(budget),food_type:diet,
          restaurant_query:restaurantQuery.trim(),food_wish:wish.trim()
        }, {timeout:45000,signal:controller.signal});
        const r=response.data;
        if(!r||r.error||!r.route||!Array.isArray(r.route.coordinates)||routePath(r.route.coordinates).length < 2)
          throw new Error(r?.error||m.label+' route unavailable.');
        if(!alive())return;
        const eligible = routePlaces(r);
        const suggestions=recommendStops(eligible,{wish,restaurantQuery,style,budget,onlyOpen,duration:r.duration_minutes});
        setRouteOptions(old=>({...old,[m.value]:{...r,route_places:eligible}}));
        setSelectedByMode(old=>({...old,[m.value]:suggestions}));
        if(!published){
          published=true;setMode(m.value);setLoading(false);
          setBrowse(wish.trim()?'craving':'all');
        }
      }catch(err){
        if(alive())failures.push({label:m.label,error:err.response?.data?.error||err.message||'Route unavailable'});
      }finally{
        if(alive())setPendingModes(old=>old.filter(value=>value!==m.value));
      }
    };
    // Selected travel mode becomes available first. Other modes load lazily.
    try{
      await loadMode(MODES.find(m=>m.value===requested)||MODES[0]);
      if(!alive())return;
      await Promise.allSettled(MODES.filter(m=>m.value!==requested).map(loadMode));
      if(!alive())return;
      if(!published)setError(failures[0]?.error||'No route was returned. Try again.');
      else if(failures.length)setWarning(failures.map(f=>f.label).join(', ')+' route unavailable. Other available routes can still be used.');
    }finally{if(alive()){setLoading(false);setPendingModes([]);}}
  }
  function selectMode(next) {
    if (data && !routeOptions[next]) resetRoutes();
    setMode(next);setResultPage(1); setFocusedId(null); setPreview(null); setError('');
  }
  function changeOpenFilter(value) {
    setOnlyOpen(value); setFocusedId(null); setPreview(null);
    setResultPage(1);
  }
  function toggleStop(p) {
    if (!data) return;
    // Never allow a raw or stale recommendation to bypass the route corridor.
    const eligible = places.find(place => keyOf(place) === keyOf(p));
    if (!eligible) { setError('This restaurant is outside the route corridor.'); return; }
    p = eligible;
    const existing = selectedByMode[mode] || [];
    if (existing.some(s => keyOf(s) === keyOf(p))) {
      setSelectedByMode(old => ({ ...old, [mode]: existing.filter(s => keyOf(s) !== keyOf(p)) }));
      setError(''); return;
    }
    if (onlyOpen && p.open_now !== true) { setError('This restaurant is not confirmed open.'); return; }
    // Count retained hidden stops to prevent exceeding four when the filter is switched off.
    if (existing.length >= MAX_STOPS) { setError('You can save up to four stops per route. Turn off Open now to review any hidden stops.'); return; }
    if (total + cost(p) > budget && !window.confirm('Adding this stop exceeds your approximate budget. Continue?')) return;
    setSelectedByMode(old => ({ ...old, [mode]: sorted([...existing, p]) }));
    setError('');
  }
  function previewPlace(p) {
    setFocusedId({ id: p.id, request: Date.now() }); setPreview(p);
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  const shownPlaces = useMemo(() => {
    const q=search.trim().toLowerCase();
    return visiblePlaces.filter(p=>{
      const type=String(p.category||'').toLowerCase();
      const typeOk=category==='all'||(category==='cafe'?/caf[eé]|coffee/.test(type):type.includes(category));
      const words=[p.name,p.category,p.cuisine,p.address].filter(Boolean).join(' ').toLowerCase();
      const browseOk=browse==='all'||(browse==='craving'&&cravingMatches(p,wish))||
        (browse==='selected'&&selected.some(s=>keyOf(s)===keyOf(p)))||
        (browse==='recommended'&&(recommendedIds.has(keyOf(p))||p.is_requested_stop||p.matches_food_wish));
      return (!q||words.includes(q))&&typeOk&&browseOk;
    }).sort((a,b)=>sortBy==='rating'?Number(b.rating||0)-Number(a.rating||0):
      searchKind==='near'?Number(a.nearby_distance_m)-Number(b.nearby_distance_m):
      sortBy==='detour'?detour(a)-detour(b):progress(a)-progress(b));
  },[visiblePlaces,search,category,browse,selected,recommendedIds,sortBy,searchKind,wish]);
  useEffect(()=>{setResultPage(1);setFocusedId(null);setPreview(null);},[data,nearResult,searchKind,search,category,browse,sortBy,onlyOpen,diet,budget]);
  const pageInfo=useMemo(()=>paginateRestaurants(shownPlaces,resultPage),[shownPlaces,resultPage]);
  const markerLabels=useMemo(()=>Object.fromEntries(pageInfo.items.map((p,i)=>[keyOf(p),pageInfo.first+i])),[pageInfo]);
  const mapPlaces=useMemo(()=>{
    const items=new Map(pageInfo.items.map(p=>[keyOf(p),p]));
    selected.forEach(p=>{if(!items.has(keyOf(p)))items.set(keyOf(p),p);});
    return [...items.values()];
  },[pageInfo,selected]);
  function changePage(page) {
    setResultPage(page);setFocusedId(null);setPreview(null);
  }
  const basePath=routePath(data?.route?.coordinates);
  const navOrigin=pointOf(data?.start)||basePath[0]||data?.start?.name||start;
  const navDestination=pointOf(data?.end)||basePath.at(-1)||data?.end?.name||end;
  const navigationParts=data?googleRouteParts({
    origin:navOrigin,destination:navDestination,stops:selected,mode:activeMode
  }):[];
  const nextMapsUrl=data?googleDirectionsUrl({destination:selected[0]||navDestination,mode:activeMode,navigation:true}):'';
  const displayedRoute=itinerary?.coordinates||data?.route?.coordinates||EMPTY_ROUTE;
  const shownDuration=itinerary?.minutes??data?.duration_minutes;
  const shownDistance=itinerary?.distanceKm??data?.distance_km;
  async function previewItinerary() {
    if(!data||!selected.length||previewBusy)return;
    const path=routePath(data.route?.coordinates);
    const startPoint=pointOf(data.start)||path[0], endPoint=pointOf(data.end)||path.at(-1);
    const targets=[...selected.map(pointOf),endPoint];
    if(!startPoint||targets.some(p=>!p)){
      setItineraryError('A stop has no location. Remove it and try again.');return;
    }
    itineraryRequest.current?.abort();
    const controller=new AbortController();itineraryRequest.current=controller;
    setPreviewBusy(true);setItineraryError('');
    let cursor=startPoint,distance=0,seconds=0;
    const coordinates=[];
    try{
      for(const destination of targets){
        const response=await api.post('/foodwalk/navigation-route/',{
          origin:{latitude:cursor.lat,longitude:cursor.lng},
          destination:{latitude:destination.lat,longitude:destination.lng},
          travel_mode:backendTravelMode(activeMode)
        },{signal:controller.signal,timeout:25000});
        if(controller.signal.aborted)return;
        const route=response.data?.route, points=extractRoutePoints(route);
        const legDistance=Number(route?.distanceMeters),legSeconds=parseFloat(String(route?.duration??''));
        if(points.length<2||!Number.isFinite(legDistance)||!Number.isFinite(legSeconds))throw new Error('A route leg could not be calculated.');
        coordinates.push(...(coordinates.length?points.slice(1):points).map(p=>[p.lng,p.lat]));
        seconds+=legSeconds;distance+=legDistance;cursor=destination;
      }
      if(!controller.signal.aborted&&itineraryRequest.current===controller)setItinerary({coordinates,minutes:seconds/60,distanceKm:Number((distance/1000).toFixed(1))});
    }catch(err){
      if(!controller.signal.aborted&&itineraryRequest.current===controller)setItineraryError(err.response?.data?.error||err.message||'Preview unavailable. You can still open Google Maps.');
    }finally{
      if(itineraryRequest.current===controller)setPreviewBusy(false);
    }
  }
  function cancelPreview(){itineraryRequest.current?.abort();itineraryRequest.current=null;setPreviewBusy(false);}
  function journey() {
    if (!data) return;
    navigate('/food-walk/journey', { state: { foodJourney: {
      origin: data.start?.name || (useGps?'Current location':start), destination: data.end?.name || end,
      travelMinutes: shownDuration, travelMode: activeMode,
      mealPreference: meal, foodWish: wish,
      planStyle: style,
      places: visiblePlaces.map(p => ({ ...p, routeMinutes: Math.round(progress(p) * Number(data.duration_minutes || 0) / 100), stopMinutes: /coffee|cafe|café|bakery|snack/i.test(String(p.category || '')) ? 15 : 30, estimatedCost: p.estimated_cost })),
      routeCoordinates: data.route?.coordinates || [],
      selectedIds: selected.map(keyOf), budget: Number(budget),
    } } });
  }

  const isNear=searchKind==='near';
  const searched=Boolean(data||nearResult);
  const heading=searched
    ? (browse==='craving'&&wish.trim()?wish.trim(): 'Restaurants')+(isNear?' near '+short(nearResult?.label||start):' along your route')
    : isNear?'Restaurants near you':'Restaurants along your route';
  const clearGps=()=>{setUseGps(false);setGps(null);setStartPreview(null);setGpsWarning('');resetRoutes();};
  const resetListFilters=()=>{setBrowse('all');setCategory('all');setSearch('');setOnlyOpen(false);setResultPage(1);};

  return <main className="foodwalk fw-redesign fwc-page">
    <div className="fwc-shell">
      <header className="fwc-brandbar">
        <div><button type="button" className="fwc-wordmark" onClick={()=>navigate('/')}>FoodKindl</button><span className="fwc-breadcrumb">/ Food Walk</span></div>
        <span className="fwc-guest">Explore without signing in</span>
      </header>

      <section className="fwc-search-hero">
        <h1>Find what you're craving.</h1>
        <p>Discover great food near you or along your journey.</p>
        <div className="fwc-search-tabs" aria-label="Search mode">
          <button type="button" aria-pressed={isNear} className={isNear?'is-active':''} disabled={loading||gpsLoading} onClick={()=>changeSearchKind('near')}>⌖ Near me</button>
          <button type="button" aria-pressed={!isNear} className={!isNear?'is-active':''} disabled={loading||gpsLoading} onClick={()=>changeSearchKind('route')}>↝ Along my route</button>
        </div>
        <form onSubmit={build} ref={formRef}>
          <fieldset disabled={loading||gpsLoading} className={'fwc-searchbar'+(isNear?' is-near':'')}>
            <div className="fwc-search-field">
              <label htmlFor="fwc-craving">What are you craving?</label>
              <div className="fwc-location-entry"><span className="fwc-field-symbol" aria-hidden="true">⌕</span>
                <input id="fwc-craving" value={wish} placeholder="e.g. Shawarma" maxLength={120} onChange={e=>chooseCraving(e.target.value)}/>
              </div>
            </div>
            <LocationInput label={isNear?'Location':'Starting point'} value={start} placeholder="Area or landmark" suggestions={startSuggestions}
              useGps={useGps} gpsLoading={gpsLoading} gpsButton={useMyLocation} onClearGps={clearGps}
              onChange={v=>{setStart(v);setEditingStart(true);setStartPreview(null);resetRoutes();}}
              onChoose={v=>{setStart(locationName(v));setStartPreview(v);setEditingStart(false);resetRoutes();}}/>
            {!isNear&&<LocationInput label="Destination" value={end} placeholder="Where are you heading?" suggestions={endSuggestions}
              onChange={v=>{setEnd(v);setEditingEnd(true);resetRoutes();}}
              onChoose={v=>{setEnd(locationName(v));setEditingEnd(false);resetRoutes();}}/>}
            <button type="submit" className="fwc-submit" disabled={loading||gpsLoading}>
              {gpsLoading?'Finding location…':loading?'Searching…':isNear?'Find nearby food':'Find route stops'} <span aria-hidden="true">→</span>
            </button>
          </fieldset>
        </form>
        <div className="fwc-popular"><span>Popular cravings</span>
          {CRAVINGS.map(([name,icon])=><button type="button" key={name} disabled={loading||gpsLoading} aria-pressed={wish.toLowerCase()===name.toLowerCase()} className={wish.toLowerCase()===name.toLowerCase()?'is-active':''} onClick={()=>chooseCraving(name)}><span aria-hidden="true">{icon}</span> {name}</button>)}
        </div>
        {gpsWarning&&<p className="fwc-notice" role="status">{gpsWarning}</p>}
      </section>

      <section className="fwc-content">
        <div className="fwc-filters" aria-label="Search filters">
          {!isNear&&<label className="fwc-select-wrap"><span className="fwc-filter-label">Travel</span>
            <select aria-label="Travel mode" value={mode} disabled={loading} onChange={e=>selectMode(e.target.value)}>
              {MODES.map(m=><option key={m.value} value={m.value}>{m.label}{pendingModes.includes(m.value)&&data?' (loading)':''}</option>)}
            </select></label>}
          <span className="fwc-distance-chip" title={isNear?'Straight-line distance from searched location':'Straight-line distance from the original road route; actual detour may be longer.'}>{isNear?'Within '+NEARBY_RADIUS_METRES/1000+' km':'Within '+ROUTE_CORRIDOR_METRES+' m of route'}</span>
          <button type="button" className={'fwc-filter-button'+(onlyOpen?' is-active':'')} disabled={loading} aria-pressed={onlyOpen} onClick={()=>changeOpenFilter(!onlyOpen)}>{onlyOpen?'✓ Open now':'◷ Open now'}</button>
          <label className="fwc-select-wrap"><span className="fwc-filter-label">Budget</span><select aria-label="Budget per person" disabled={loading} value={budget} onChange={e=>changePreference(setBudget,Number(e.target.value))}>
            {[200,300,500,750,1000,1500,2000].map(n=><option value={n} key={n}>Up to {money(n)} / person</option>)}
          </select></label>
          <label className="fwc-select-wrap"><span className="fwc-filter-label">Food preference</span><select aria-label="Food preference" disabled={loading} value={diet} onChange={e=>changePreference(setDiet,e.target.value)}>
            <option value="all">All food</option><option value="veg">Vegetarian</option><option value="non-veg">Non-veg</option>
          </select></label>
          {!isNear&&<button type="button" className="fwc-filter-button" aria-expanded={advanced} disabled={loading} onClick={()=>setAdvanced(v=>!v)}>{advanced?'−':'+'} Route preferences</button>}
        </div>
        {!isNear&&advanced&&<div className="fwc-advanced-panel">
          <div>
            <label htmlFor="fwc-plan-style">How do you want to explore?</label>
            <select id="fwc-plan-style" value={style} disabled={loading} onChange={e=>changePreference(setStyle,e.target.value)}>
              <option value="single">One great stop (default)</option><option value="trail">Tasting trail</option><option value="browse">Discover only</option>
            </select>
          </div>
          <div>
            <label htmlFor="fwc-restaurant-query">Must-visit restaurant (optional)</label>
            <input id="fwc-restaurant-query" maxLength={120} value={restaurantQuery} placeholder="Restaurant name" disabled={loading} onChange={e=>changePreference(setRestaurantQuery,e.target.value)}/>
          </div>
          <details><summary>What do these options mean?</summary><p><b>One great stop:</b> suggest one craving match. <b>Tasting trail:</b> suggest a few optional stops. <b>Discover only:</b> choose stops yourself. All suggested places must be close to your route.</p></details>
        </div>}
        {error&&<p className="fwc-notice fwc-error" role="alert">{String(error)}</p>}
        {warning&&<p className="fwc-notice" role="status">{warning}</p>}
        {data?.warning&&<p className="fwc-notice">{String(data.warning)}</p>}
        {data?.food_preference_note&&<p className="fwc-notice">{String(data.food_preference_note)}</p>}

        {data&&<div className="fwc-route-strip" aria-label="Route and estimated travel time">
          <div className="fwc-route-name"><strong>{short(data.start?.name||(useGps?'Current location':start))} → {short(data.end?.name||end)}</strong><small>{itinerary?'Via selected stops':'Original route'}</small></div>
          <div><strong>{shownDistance ?? '—'} km</strong><small>Distance</small></div>
          <div><strong>{formatTravelTime(shownDuration)}</strong><small>Travel time</small></div>
          <div><strong>{selected.length}/{MAX_STOPS}</strong><small>Selected stops</small></div>
        </div>}

        <div className="fwc-results-layout">
          <section className="fwc-results" ref={resultsRef}>
            <div className="fwc-results-heading">
              <div><h2>{heading}</h2>
                <p role="status">{loading?'Searching for restaurants…':searched?pageInfo.total?('Showing '+pageInfo.first+'–'+pageInfo.last+' of '+pageInfo.total+' restaurants'):'No matching restaurants':'Search above to discover food stops.'}</p>
              </div>
              {searched&&<select aria-label="Sort restaurants" className="fwc-sort" value={sortBy} onChange={e=>setSortBy(e.target.value)}>
                <option value="detour">{isNear?'Nearest':'Closest to route'}</option>
                {!isNear&&<option value="route">Along route</option>}<option value="rating">Highest rated</option>
              </select>}
            </div>
            {searched&&<div className="fwc-list-tools">
              <div className="fwc-list-tabs" aria-label="Restaurant results">
                {wish.trim()&&<button type="button" aria-pressed={browse==='craving'} className={browse==='craving'?'is-active':''} onClick={()=>setBrowse('craving')}>Craving matches</button>}
                <button type="button" aria-pressed={browse==='all'} className={browse==='all'?'is-active':''} onClick={()=>setBrowse('all')}>All places</button>
                {data&&<button type="button" aria-pressed={browse==='selected'} className={browse==='selected'?'is-active':''} onClick={()=>setBrowse('selected')}>My stops ({selected.length})</button>}
              </div>
              <div className="fwc-list-search"><input aria-label="Search these restaurants" placeholder="Filter restaurants" value={search} onChange={e=>setSearch(e.target.value)}/>
                <select aria-label="Restaurant type" value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All types</option><option value="restaurant">Restaurants</option><option value="cafe">Cafés</option><option value="bakery">Bakeries</option></select>
              </div>
              {pageInfo.pageCount>1&&<Pagination pageInfo={pageInfo} onChange={changePage}/>}
            </div>}
            {loading?<div className="fwc-empty" role="status"><span className="fwc-spinner" aria-hidden="true"/> {isNear?'Finding nearby restaurants…':'Finding your route and restaurants along it…'}</div>:
              pageInfo.items.length>0?<div className="fwc-list" key={pageInfo.page}>
                {pageInfo.items.map((p,index)=><PlaceCard key={keyOf(p)} p={p} number={pageInfo.first+index} chosen={selected.some(s=>keyOf(s)===keyOf(p))} recommended={recommendedIds.has(keyOf(p))} near={isNear} wish={wish} canAdd={Boolean(data)} onToggle={toggleStop} onPreview={previewPlace} focused={keyOf(p)===String(focusedId?.id)}/>)}
              </div>:
              <div className="fwc-empty"><h3>{searched?'No matching restaurants':isNear?'Discover food near your location':'Where are you heading?'}</h3>
                <p>{searched?(places.length?'Try All places or clear the result filters.':isNear?'No results were found within 3 km. Try another location.':'No restaurants were returned within 500 m of this route. You can still navigate directly to your destination.'):'Enter your craving and '+(isNear?'location':'route')+', then search.'}</p>
                {searched&&places.length>0&&<button type="button" className="fwc-outline" onClick={resetListFilters}>Clear filters</button>}
              </div>}
            {pageInfo.pageCount>1&&<div className="fwc-page-footer"><small>{pageInfo.first}–{pageInfo.last} of {pageInfo.total}</small><Pagination pageInfo={pageInfo} onChange={page=>{changePage(page);resultsRef.current?.scrollIntoView({behavior:'smooth',block:'start'});}}/></div>}
          </section>

          <aside className="fwc-map-column">
            <section className="fwc-map-card" ref={mapRef}>
              <div className="fwc-map-heading"><h2>{isNear?'Nearby map':'Route map'}</h2><span>{pageInfo.items.length} on this page</span></div>
              <GoogleFoodWalkMap route={displayedRoute} baseRoute={data?.route?.coordinates}
                start={data?.start||nearResult?.point||startPreview} end={data?.end}
                places={mapPlaces} selected={selected} travelMode={activeMode}
                onToggle={data?toggleStop:undefined} focusedId={focusedId}
                currentLocation={useGps?gps:null} searching={loading} compact markerLabels={markerLabels} searchKind={searchKind}/>
              <div className="fwc-map-note" role="status">
                {preview?<><span>{preview.name}</span><button type="button" className="fwc-text-button" onClick={()=>{setPreview(null);setFocusedId(null);}}>Dismiss</button></>:<span>{searched?'Pins correspond to this page and your selected stops. Tap to see details.':'Your route and results will appear here.'}</span>}
              </div>
              {data&&<div className="fwc-map-actions">
                {selected.length>0&&<button type="button" className="fwc-outline" disabled={previewBusy} onClick={previewItinerary}>{previewBusy?'Calculating…':itinerary?'Refresh stop route':'Preview route via stops'}</button>}
                {previewBusy&&<button type="button" className="fwc-outline" onClick={cancelPreview}>Cancel</button>}
                {itinerary&&<button type="button" className="fwc-outline" onClick={()=>setItinerary(null)}>Original route</button>}
              </div>}
              {itineraryError&&<p className="fwc-notice fwc-error">{itineraryError}</p>}
            </section>

            {data&&<section className="fwc-itinerary">
              <div className="fwc-itinerary-heading"><h2>Your stops</h2><span>{selected.length}/{MAX_STOPS}</span></div>
              <ol className="fwc-stoplist">
                <li><span className="fwc-stop-dot">A</span><div><small>Start</small><b>{short(data.start?.name||(useGps?'Current location':start))}</b></div></li>
                {selected.map((p,i)=><li key={keyOf(p)}><span className="fwc-stop-dot fwc-stop-number">{i+1}</span><div><b>{p.name}</b><small>{validCost(p)?'~'+money(cost(p)):'Price unknown'}</small></div><button className="fwc-text-button" type="button" aria-label={'Remove '+p.name} onClick={()=>toggleStop(p)}>×</button></li>)}
                <li><span className="fwc-stop-dot">B</span><div><small>Finish</small><b>{short(data.end?.name||end)}</b></div></li>
              </ol>
              {!selected.length&&<p className="fwc-muted">Add restaurants from the list or navigate directly.</p>}
              {hiddenCount>0&&<p className="fwc-notice">{hiddenCount} saved stop(s) hidden by Open now. <button type="button" className="fwc-text-button" onClick={()=>changeOpenFilter(false)}>Show all</button></p>}
              <div className="fwc-spend"><span>Estimated food spend</span><b>{money(total)}{hasUnknownCost?'+':''}</b></div>
              <button type="button" className="fwc-primary" onClick={journey}>Start Food Journey →</button>
              {nextMapsUrl&&<a className="fwc-navigation" target="_blank" rel="noopener noreferrer" href={nextMapsUrl}>Navigate to {selected.length?'next stop':'destination'} ↗</a>}
              <details className="fwc-google-options"><summary>Open full route in Google Maps</summary>
                {navigationParts.map(part=><a key={part.label} className="fwc-outline" href={part.url} target="_blank" rel="noopener noreferrer">{part.label} ↗</a>)}
                {selected.length>3&&<small>Four stops use two route links for mobile browser compatibility.</small>}
              </details>
              <p className="fwc-fineprint">500 m is straight-line distance from the original route. Preview your stops for actual detour travel time.</p>
            </section>}
          </aside>
        </div>
        {data&&!loading&&accessToken&&<div className="fwc-review"><ShareExperience feature="food_walk" eligible={reviewEligible} accessToken={accessToken}/></div>}
      </section>
    </div>
  </main>;
}
