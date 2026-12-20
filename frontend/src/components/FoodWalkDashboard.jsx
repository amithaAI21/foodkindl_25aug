import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import ShareExperience from '../components/ShareExperience';
import GoogleFoodWalkMap from '../components/GoogleFoodWalkMap';
import './FoodWalkDashboard.css';
import './FoodWalkDiscover.css';

const MODES = [
  { value: 'walking', label: 'Walk', icon: '🚶', mapsMode: 'walking' },
  { value: 'bike', label: 'Motorbike', icon: '🏍', mapsMode: 'two-wheeler' },
  { value: 'car', label: 'Car', icon: '🚗', mapsMode: 'driving' },
];
const MOODS = [
  { name: 'Breakfast trail', note: 'Dosa, idli & filter coffee', icon: '☀', wish: 'South Indian breakfast' },
  { name: 'Café hopping', note: 'Coffee & a little conversation', icon: '☕', wish: 'Coffee and cafés' },
  { name: 'Street food', note: 'Local bites worth a detour', icon: '🥙', wish: 'Street food and snacks' },
  { name: 'Biryani hunt', note: 'Find your favourite plate', icon: '🍛', wish: 'Biryani' },
];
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
  return [...places.values()];
}
function openRecommendations(data, budget) {
  const options = openOnly(routePlaces(data));
  const selected = [];
  let remaining = Number(budget);
  for (const target of [5, 35, 65, 90]) {
    const eligible = options.filter(p => !selected.some(s => keyOf(s) === keyOf(p)) && validCost(p) && cost(p) <= remaining);
    if (!eligible.length) break;
    const score = p => Math.abs(progress(p) - target) + (Number.isFinite(detour(p)) ? detour(p) * 20 : 100);
    eligible.sort((a, b) => score(a) - score(b));
    selected.push(eligible[0]);
    remaining -= cost(eligible[0]);
  }
  return sorted(selected);
}
function LocationInput({ label, value, onChange, suggestions, onChoose, placeholder, disabled }) {
  return <div className="fwd-field">
    <label htmlFor={label === 'Starting point' ? 'fwd-start' : 'fwd-end'}>{label}</label>
    <div className="fwd-location-input">
      <span aria-hidden="true" className={label === 'Starting point' ? 'fwd-origin-dot' : 'fwd-end-dot'} />
      <input id={label === 'Starting point' ? 'fwd-start' : 'fwd-end'} value={value} disabled={disabled}
        onChange={e => onChange(e.target.value)} autoComplete="off" placeholder={placeholder} required />
    </div>
    {!!suggestions.length && <div className="fwd-suggestions" aria-label={label + ' suggestions'}>
      {suggestions.map((s, i) => <button key={s.id ?? i} type="button" onClick={() => onChoose(s)}>{s.display_name || s.label}</button>)}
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
function SectionHeading({ number, title, note }) {
  return <div className="fwd-section-heading"><span className="fwd-step">{number}</span>
    <div><h2>{title}</h2><p>{note}</p></div></div>;
}
function PlaceCard({ p, chosen, recommended, canAdd, onToggle, onPreview }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const photo = p.photo_url || p.image_url || p.photoUrl;
  useEffect(() => setPhotoFailed(false), [photo]);
  return <article className={'fwd-place-card' + (chosen ? ' is-chosen' : '')}>
    <div className="fwd-place-image">
      {photo && !photoFailed ? <img src={photo} loading="lazy" alt={p.name} onError={() => setPhotoFailed(true)} />
        : <div className="fwd-photo-placeholder"><span>🍽</span><small>Photo unavailable</small></div>}
      {(chosen || p.is_requested_stop || p.matches_food_wish || recommended) &&
        <span className="fwd-place-badge">{chosen ? '✓ On your walk' : p.is_requested_stop ? 'Your restaurant' : p.matches_food_wish ? 'Matches your craving' : 'Recommended'}</span>}
      {p.rating != null && <span className="fwd-rating">★ {p.rating}</span>}
    </div>
    <div className="fwd-place-body">
      <h3>{p.name}</h3>
      <p>{p.category || 'Food stop'}{p.cuisine ? ' · ' + p.cuisine : ''}</p>
      {p.address && <p className="fwd-address">{p.address}</p>}
      <div className="fwd-place-details">
        <span>{Number.isFinite(detour(p)) ? detour(p).toFixed(1) + ' km detour' : 'Detour not estimated'}</span>
        <span>{validCost(p) ? '~' + money(cost(p)) : 'Price unknown'}</span>
      </div>
      <p className={'fwd-hours ' + (p.open_now === true ? 'is-open' : '')}>{p.open_now === true ? '● Open now' : p.open_now === false ? '● Closed now' : 'Opening hours unknown'}</p>
      <div className="fwd-place-actions">
        <button type="button" className="fwd-outline" onClick={() => onPreview(p)}>Show on map</button>
        {canAdd && <button type="button" className={chosen ? 'fwd-outline fwd-remove' : 'fwd-primary'} onClick={() => onToggle(p)}>{chosen ? '✓ Remove' : '+ Add stop'}</button>}
      </div>
    </div>
  </article>;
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
  const [startPlaces, setStartPlaces] = useState([]);
  const [startPlacesLoading, setStartPlacesLoading] = useState(false);
  const [mode, setMode] = useState('walking');
  const [routeOptions, setRouteOptions] = useState({});
  const [selectedByMode, setSelectedByMode] = useState({});
  const [diet, setDiet] = useState('all');
  const [budget, setBudget] = useState(1000);
  const [meal, setMeal] = useState('');
  const [wish, setWish] = useState('');
  const [restaurantQuery, setRestaurantQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [focusedId, setFocusedId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [browse, setBrowse] = useState('recommended');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sortBy, setSortBy] = useState('route');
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
  const activeMode = data?.travel_mode || mode;
  const startSuggestions = useLocationSuggestions(start, editingStart && !useGps && !loading);
  const endSuggestions = useLocationSuggestions(end, editingEnd && !loading);
  const places = useMemo(() => data ? routePlaces(data) : withIds(startPlaces), [data, startPlaces]);
  const visiblePlaces = useMemo(() => onlyOpen ? openOnly(places) : places, [places, onlyOpen]);
  const selected = useMemo(() => {
    const stops = selectedByMode[mode] || [];
    // Preserve a user's choices if they temporarily hide closed places.
    return sorted(onlyOpen ? openOnly(stops) : stops);
  }, [selectedByMode, mode, onlyOpen]);
  const total = selected.reduce((sum, p) => sum + cost(p), 0);
  const hasUnknownCost = selected.some(p => !validCost(p));
  const hiddenCount = Math.max(0, (selectedByMode[mode] || []).length - selected.length);
  const recommendedIds = useMemo(() => new Set(withIds(data?.recommended_stops).map(keyOf)), [data]);
  const previewPosition = useMemo(() => {
    const p = useGps ? gps : startPreview;
    return p?.latitude != null && p?.longitude != null ? { latitude: p.latitude, longitude: p.longitude } : null;
  }, [useGps, gps, startPreview]);

  useEffect(() => {
    let alive = true;
    if (!previewPosition) { setStartPlaces([]); setStartPlacesLoading(false); return undefined; }
    setStartPlaces([]); setStartPlacesLoading(true);
    api.get('/foodwalk/nearby-restaurants/', { params: previewPosition, timeout: 20000 })
      .then(r => { if (alive) setStartPlaces(withIds(r.data?.places)); })
      .catch(() => { if (alive) setStartPlaces([]); })
      .finally(() => { if (alive) setStartPlacesLoading(false); });
    return () => { alive = false; };
  }, [previewPosition]);

  function resetRoutes() {
    setRouteOptions({}); setSelectedByMode({}); setFocusedId(null); setPreview(null); setWarning(''); setError('');
    setBrowse('recommended'); setSearch(''); setCategory('all');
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
    return () => { mounted.current = false; stopGpsSearch(); };
  }, []);
  function useMyLocation() {
    if (!navigator.geolocation) { setError('Location is not supported by this browser.'); return; }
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
      else { stopGpsSearch(); setError(message); }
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
    if (data) resetRoutes();
  }
  function chooseMood(mood) {
    setMeal(mood.name); setWish(mood.wish);
    if (data) resetRoutes();
  }
  async function build(e) {
    e.preventDefault();
    if (loading || gpsLoading) return;
    if ((!useGps && !start.trim()) || !end.trim()) { setError('Enter a starting point and destination.'); return; }
    const origin = useGps && gps ? gps.latitude + ',' + gps.longitude : start.trim();
    setEditingStart(false); setEditingEnd(false);
    setLoading(true); resetRoutes();
    try {
      const results = await Promise.allSettled(MODES.map(async m => {
        const response = await api.post('/foodwalk/build-food-walk/', {
          start: origin, end: end.trim(), travel_mode: m.value,
          budget_per_person: Number(budget), food_type: diet,
          restaurant_query: restaurantQuery.trim(), food_wish: wish.trim(),
        }, { timeout: 60000 });
        const r = response.data;
        if (!r || r.error || !r.route || !Array.isArray(r.route.coordinates) || !r.route.coordinates.length)
          throw new Error(r?.error || m.label + ' route unavailable.');
        return [m.value, r];
      }));
      if (!mounted.current) return;
      const available = Object.fromEntries(results.filter(r => r.status === 'fulfilled').map(r => r.value));
      if (!Object.keys(available).length) throw results.find(r => r.status === 'rejected')?.reason || new Error('No routes returned.');
      const selections = Object.fromEntries(Object.entries(available).map(([m, r]) => [
        m, onlyOpen ? openRecommendations(r, budget) : sorted(withIds(r.recommended_stops)).slice(0, 4)
      ]));
      const initialMode = available[mode] ? mode : Object.keys(available)[0];
      setRouteOptions(available); setSelectedByMode(selections); setMode(initialMode);
      if (onlyOpen) setBrowse('all');
      const failed = results.map((r, i) => r.status === 'rejected' ? MODES[i].label : null).filter(Boolean);
      if (failed.length) setWarning(failed.join(', ') + ' route unavailable. The other options are ready.');
    } catch (e) {
      if (mounted.current) setError(e.response?.data?.error || e.message || 'Food Walk could not be built. Try again.');
    } finally { if (mounted.current) setLoading(false); }
  }
  function selectMode(next) {
    if (data && !routeOptions[next]) return;
    setMode(next); setFocusedId(null); setPreview(null); setError('');
  }
  function changeOpenFilter(value) {
    setOnlyOpen(value); setFocusedId(null); setPreview(null);
    if (value) setBrowse('all');
  }
  function toggleStop(p) {
    if (!data) return;
    const existing = selectedByMode[mode] || [];
    if (existing.some(s => keyOf(s) === keyOf(p))) {
      setSelectedByMode(old => ({ ...old, [mode]: existing.filter(s => keyOf(s) !== keyOf(p)) }));
      setError(''); return;
    }
    if (onlyOpen && p.open_now !== true) { setError('This restaurant is not confirmed open.'); return; }
    // Count retained hidden stops to prevent exceeding four when the filter is switched off.
    if (existing.length >= 4) { setError('You can save up to four stops per route. Turn off Open now to review any hidden stops.'); return; }
    if (total + cost(p) > budget && !window.confirm('Adding this stop exceeds your approximate budget. Continue?')) return;
    setSelectedByMode(old => ({ ...old, [mode]: sorted([...existing, p]) }));
    setError('');
  }
  function previewPlace(p) {
    setFocusedId({ id: p.id, request: Date.now() }); setPreview(p);
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  const shownPlaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visiblePlaces.filter(p => {
      const type = String(p.category || '').toLowerCase();
      const typeOk = category === 'all' || (category === 'cafe' ? /caf[eé]|coffee/.test(type) : type.includes(category));
      const words = [p.name, p.category, p.cuisine, p.address].filter(Boolean).join(' ').toLowerCase();
      const browseOk = !data || browse === 'all' || (browse === 'selected' && selected.some(s => keyOf(s) === keyOf(p))) ||
        (browse === 'recommended' && (recommendedIds.has(keyOf(p)) || p.is_requested_stop || p.matches_food_wish || p.near_start));
      return (!q || words.includes(q)) && typeOk && browseOk;
    }).sort((a, b) => sortBy === 'rating' ? Number(b.rating || 0) - Number(a.rating || 0) : sortBy === 'detour' ? detour(a) - detour(b) : progress(a) - progress(b));
  }, [visiblePlaces, search, category, browse, data, selected, recommendedIds, sortBy]);

  function directionsUrl() {
    if (!data) return '#';
    const modeName = MODES.find(m => m.value === activeMode)?.mapsMode || 'walking';
    const position = p => p?.latitude != null && p?.longitude != null ? p.latitude + ',' + p.longitude : p?.name;
    const params = new URLSearchParams({
      api: '1', origin: position(data.start) || (useGps && gps ? gps.latitude + ',' + gps.longitude : start),
      destination: position(data.end) || end, travelmode: modeName,
    });
    const stops = selected.map(p => position(p) || p.name).filter(Boolean);
    if (stops.length) params.set('waypoints', stops.join('|'));
    return 'https://www.google.com/maps/dir/?' + params.toString();
  }
  function journey() {
    if (!data) return;
    navigate('/food-walk/journey', { state: { foodJourney: {
      origin: data.start?.name || start, destination: data.end?.name || end,
      travelMinutes: data.duration_minutes, travelMode: activeMode,
      mealPreference: meal, foodWish: wish,
      places: visiblePlaces.map(p => ({ ...p, routeMinutes: Math.round(progress(p) * Number(data.duration_minutes || 0) / 100), stopMinutes: 30, estimatedCost: p.estimated_cost })),
      routeCoordinates: data.route?.coordinates || [],
      selectedIds: selected.map(keyOf), budget: Number(budget),
    } } });
  }

  return <main className="foodwalk fwd-discover">
    <header className="fwd-hero">
      <div className="fwd-hero-content">
        <span className="fwd-kicker">FOODKINDL · FOOD WALK</span>
        <h1>Take the delicious<br className="fwd-hero-break" /> route.</h1>
        <p>Turn an everyday journey into a food adventure. Discover local favourites, choose stops along the way, and enjoy the journey at your own pace.</p>
        <button type="button" className="fwd-hero-link" onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Plan your Food Walk <span aria-hidden="true">↓</span></button>
      </div>
    </header>

    <section className="fwd-moods" aria-label="Food walk inspiration">
      <div className="fwd-mood-heading"><h2>What are you in the mood for?</h2><p>Choose an inspiration or create your own route.</p></div>
      <div className="fwd-mood-grid">
        {MOODS.map(m => <button type="button" key={m.name} disabled={loading || gpsLoading} aria-pressed={meal === m.name}
          className={'fwd-mood ' + (meal === m.name ? 'is-active' : '')} onClick={() => chooseMood(m)}>
          <span className="fwd-mood-icon" aria-hidden="true">{m.icon}</span><span><b>{m.name}</b><small>{m.note}</small></span><span className="fwd-mood-arrow" aria-hidden="true">›</span>
        </button>)}
      </div>
    </section>

    <div className="fwd-layout" id="fwd-plan">
      <aside className="fwd-planner">
        <form onSubmit={build} ref={formRef}>
          <fieldset disabled={loading || gpsLoading}>
            <section className="fwd-panel fwd-plan-panel">
              <SectionHeading number="1" title="Where are we going?" note="Find food along your route." />
              {useGps ? <div className="fwd-gps-info"><span>● Current location · ±{Math.round(gps?.accuracy || 0)} m</span><button type="button" onClick={() => { setUseGps(false); setGps(null); setStartPreview(null); setGpsWarning(''); resetRoutes(); }}>Enter manually</button></div> :
                <LocationInput label="Starting point" value={start} placeholder="Search an area or landmark" suggestions={startSuggestions}
                  onChange={v => { setStart(v); setEditingStart(true); setStartPreview(null); resetRoutes(); }}
                  onChoose={v => { setStart(v.display_name || v.label || ''); setStartPreview(v); setEditingStart(false); resetRoutes(); }} />}
              <button type="button" className="fwd-location-button" onClick={useMyLocation}>{gpsLoading ? 'Finding your location…' : '⌖ Use my current location'}</button>
              {gpsWarning && <p className="fwd-notice" role="status">{gpsWarning}</p>}
              <LocationInput label="Destination" value={end} placeholder="Where do you want to finish?" suggestions={endSuggestions}
                onChange={v => { setEnd(v); setEditingEnd(true); resetRoutes(); }}
                onChoose={v => { setEnd(v.display_name || v.label || ''); setEditingEnd(false); resetRoutes(); }} />
              <p className="fwd-label">Travel mode</p>
              <div className="fwd-mode-group">{MODES.map(m => <button type="button" key={m.value} aria-pressed={mode === m.value} disabled={Boolean(data) && !routeOptions[m.value]} className={mode === m.value ? 'is-active' : ''} onClick={() => selectMode(m.value)}><span aria-hidden="true">{m.icon}</span>{m.label}</button>)}</div>
            </section>

            <section className="fwd-panel fwd-plan-panel">
              <SectionHeading number="2" title="Make it your own" note="Set your tastes and a budget." />
              <p className="fwd-label">Food preference</p>
              <div className="fwd-chips">{[['all', 'All food'], ['veg', 'Vegetarian'], ['non-veg', 'Non-veg']].map(([v, l]) => <button type="button" key={v} aria-pressed={diet === v} className={diet === v ? 'is-active' : ''} onClick={() => changePreference(setDiet, v)}>{l}</button>)}</div>
              <p className="fwd-help">Confirm dietary requirements with the restaurant.</p>
              <div className="fwd-budget-label"><label htmlFor="fwd-budget">Budget per person</label><b>{money(budget)}</b></div>
              <input id="fwd-budget" className="fwd-range" type="range" min="200" max="2000" step="100" value={budget} onChange={e => changePreference(setBudget, Number(e.target.value))} />
              <div className="fwd-range-ends"><span>₹200</span><span>₹2,000</span></div>
              <label className="fwd-switch"><input type="checkbox" checked={onlyOpen} onChange={e => changeOpenFilter(e.target.checked)} /><span><b>Open now only</b><small>Exclude places with unknown or closed hours.</small></span></label>
              <label className="fwd-field"><span>Your craving (optional)</span><input maxLength={120} value={wish} placeholder="e.g. masala dosa, coffee" onChange={e => { setMeal(''); changePreference(setWish, e.target.value); }} /></label>
              <button type="button" className="fwd-advanced" aria-expanded={advanced} onClick={() => setAdvanced(v => !v)}>{advanced ? '−' : '+'} Must-visit restaurant</button>
              {advanced && <label className="fwd-field"><span>Restaurant name (optional)</span><input maxLength={120} value={restaurantQuery} placeholder="e.g. Nandhana Palace" onChange={e => changePreference(setRestaurantQuery, e.target.value)} /><small>We’ll look for a match near your route.</small></label>}
            </section>
          </fieldset>
          <button type="submit" className="fwd-primary fwd-build" disabled={loading || gpsLoading}>{loading ? 'Finding delicious stops…' : 'Find my Food Walk →'}</button>
          <p className="fwd-help fwd-privacy">GPS is optional. You can plan with two typed locations.</p>
        </form>
        {error && <p className="fwd-error" role="alert">{error}</p>}
      </aside>

      <section className="fwd-main">
        <section className="fwd-panel fwd-map-panel" ref={mapRef}>
          <div className="fwd-map-heading"><div><span className="fwd-kicker">EXPLORE THE ROUTE</span><h2>{data ? short(data.start?.name || start) + ' → ' + short(data.end?.name || end) : 'Your adventure starts here'}</h2><p>{data ? 'Compare travel modes. Each route has its own saved stops.' : 'Pick a starting point or use GPS to discover nearby restaurants.'}</p></div>
            {data && <span className="fwd-live-count">{visiblePlaces.length} places</span>}</div>
          {data && <div className="fwd-route-options" aria-label="Compare travel routes">{MODES.map(m => {
            const route = routeOptions[m.value];
            return <button type="button" key={m.value} disabled={!route} aria-pressed={mode === m.value} className={'fwd-route-option ' + (mode === m.value ? 'is-active' : '')} onClick={() => selectMode(m.value)}>
              <span className="fwd-route-option-title">{m.icon} {m.label}</span><b>{route ? route.duration_minutes + ' min' : 'Unavailable'}</b><small>{route ? route.distance_km + ' km' : 'Try another mode'}</small></button>;
          })}</div>}
          <div className="fwd-map-container">
            <GoogleFoodWalkMap route={data?.route?.coordinates || []} start={data?.start || startPreview} end={data?.end}
              places={visiblePlaces} selected={selected} travelMode={activeMode} onToggle={data ? toggleStop : undefined}
              focusedId={focusedId} currentLocation={useGps ? gps : null} />
            {loading && <div className="fwd-map-status" role="status"><span className="fwd-spinner"/> Building your routes and checking food stops…</div>}
          </div>
          <div className="fwd-map-note" role="status">
            {preview ? <><span>Showing {preview.name} on the map</span><button type="button" onClick={() => setPreview(null)}>Dismiss</button></> :
              <span>{data ? 'Tap a restaurant marker to add or remove it from your walk.' : startPlacesLoading ? 'Finding restaurants near your starting point…' : startPlaces.length ? 'Explore nearby restaurants, or build a route to add stops.' : 'Your route and restaurant locations will appear here.'}</span>}
          </div>
          {data && <div className="fwd-metrics">
            <div><small>Distance</small><b>{data.distance_km} km</b></div>
            <div><small>Travel time</small><b>{data.duration_minutes} min</b></div>
            <div><small>Est. food cost</small><b>{money(total)}{hasUnknownCost ? '+' : ''}</b></div>
            <div><small>Food stops</small><b>{selected.length}/4</b></div>
          </div>}
        </section>

        {warning && <p className="fwd-notice" role="status">{warning}</p>}
        {data?.warning && <p className="fwd-notice">{data.warning}</p>}
        {data?.food_preference_note && <p className="fwd-notice">{data.food_preference_note}</p>}

        {data ? <div className="fwd-route-results">
          <section className="fwd-results-panel">
            <div className="fwd-results-heading"><div><span className="fwd-kicker">ALONG THE WAY</span><h2>Discover your next bite</h2><p>{shownPlaces.length} matching places · Choose up to four stops.</p></div></div>
            <div className="fwd-filter-bar">
              <div className="fwd-chips" aria-label="Browse food stops">{[['recommended','Recommended'],['all','All places'],['selected','My stops']].map(([v,l]) => <button type="button" key={v} aria-pressed={browse === v} className={browse === v ? 'is-active' : ''} onClick={() => setBrowse(v)}>{l}</button>)}</div>
              <button type="button" aria-pressed={onlyOpen} className={'fwd-open-filter ' + (onlyOpen ? 'is-active' : '')} onClick={() => changeOpenFilter(!onlyOpen)}>{onlyOpen ? '✓ Open now only' : 'Open now'}</button>
              <div className="fwd-filters"><input aria-label="Search restaurants" placeholder="Search restaurants…" value={search} onChange={e => setSearch(e.target.value)} />
                <select aria-label="Restaurant type" value={category} onChange={e => setCategory(e.target.value)}><option value="all">All types</option><option value="restaurant">Restaurants</option><option value="cafe">Cafés</option><option value="bakery">Bakeries</option></select>
                <select aria-label="Sort restaurants" value={sortBy} onChange={e => setSortBy(e.target.value)}><option value="route">Along route</option><option value="rating">Highest rated</option><option value="detour">Shortest detour</option></select></div>
            </div>
            {!!shownPlaces.length ? <div className="fwd-place-grid">{shownPlaces.map(p => <PlaceCard key={keyOf(p)} p={p} chosen={selected.some(s => keyOf(s) === keyOf(p))} recommended={recommendedIds.has(keyOf(p))} canAdd onToggle={toggleStop} onPreview={previewPlace} />)}</div> :
              <div className="fwd-empty"><h3>No matching food stops</h3><p>{onlyOpen ? 'Try turning off Open now or selecting another route.' : 'Try All places, another category or a different route.'}</p><button type="button" className="fwd-outline" onClick={() => { setBrowse('all'); setCategory('all'); setSearch(''); setOnlyOpen(false); }}>Clear filters</button></div>}
          </section>

          <aside className="fwd-panel fwd-itinerary">
            <span className="fwd-kicker">YOUR PERSONAL ITINERARY</span><h2>Your Food Walk</h2>
            <div className="fwd-timeline">
              <div className="fwd-timeline-item"><span className="fwd-timeline-point fwd-first">●</span><div><small>START</small><b>{short(data.start?.name || start)}</b></div></div>
              {selected.map((p, i) => <div className="fwd-timeline-item" key={keyOf(p)}><span className="fwd-timeline-point">{i + 1}</span><div><b>{p.name}</b><small>{validCost(p) ? '~' + money(cost(p)) : 'Price unknown'}</small></div><button type="button" aria-label={'Remove ' + p.name} onClick={() => toggleStop(p)}>×</button></div>)}
              {!selected.length && <p className="fwd-timeline-empty">Add restaurants to create your itinerary.</p>}
              <div className="fwd-timeline-item"><span className="fwd-timeline-point fwd-last">●</span><div><small>FINISH</small><b>{short(data.end?.name || end)}</b></div></div>
            </div>
            {hiddenCount > 0 && <p className="fwd-notice">{hiddenCount} saved stop{hiddenCount !== 1 ? 's are' : ' is'} hidden by Open now. <button type="button" className="fwd-outline" onClick={() => changeOpenFilter(false)}>Show all saved stops</button></p>}
            <div className="fwd-spend"><div><span>Estimated food spend</span><b>{money(total)}{hasUnknownCost ? '+' : ''}</b></div><div className="fwd-budget-track"><span style={{ width: Math.min(100, total / Math.max(1, budget) * 100) + '%', background: total > budget ? '#e95e4e' : undefined }} /></div><p>{total > budget ? money(total - budget) + ' above budget' : money(budget - total) + ' of budget remaining'}{hasUnknownCost ? ' (some prices unknown)' : ''}</p></div>
            <button type="button" className="fwd-primary fwd-full" onClick={journey}>View journey & navigation →</button>
            <a className="fwd-outline fwd-full" href={directionsUrl()} target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
            <p className="fwd-help">Travel estimates use the base route. Extra stops may change total distance and time. Confirm current hours before visiting.</p>
          </aside>
        </div> : <section className="fwd-below-map">
          <div className="fwd-results-heading"><div><span className="fwd-kicker">LOCAL DISCOVERIES</span><h2>{startPlacesLoading ? 'Finding nearby food…' : visiblePlaces.length ? 'A taste of your starting area' : 'A journey worth savouring'}</h2></div></div>
          {visiblePlaces.length > 0 ? <div className="fwd-place-grid fwd-nearby">{visiblePlaces.slice(0, 6).map(p => <PlaceCard key={keyOf(p)} p={p} onPreview={previewPlace} />)}</div> :
            <div className="fwd-experience-grid">
              <div><span aria-hidden="true">☕</span><h3>Find local gems</h3><p>Explore neighbourhood cafés, street food and restaurants near your route.</p></div>
              <div><span aria-hidden="true">🧭</span><h3>Your pace, your path</h3><p>Compare walking, motorbike and driving journeys before choosing the best route.</p></div>
              <div><span aria-hidden="true">🍽</span><h3>Make every stop count</h3><p>Choose up to four food stops and see estimated spending before you leave.</p></div>
            </div>}
        </section>}

        {data && !loading && (
          <div style={{ marginTop: 24, width: '100%' }}>
            {accessToken ? (
              <ShareExperience
                feature="food_walk"
                eligible={reviewEligible}
                accessToken={accessToken}
              />
            ) : (
              <section className="fwd-panel" style={{ padding: 20 }}>
                <h2>How was your Food Walk experience?</h2>
                <p>Sign in and generate a Food Walk to share your review with the community.</p>
              </section>
            )}
          </div>
        )}
      </section>
    </div>
  </main>;
}
