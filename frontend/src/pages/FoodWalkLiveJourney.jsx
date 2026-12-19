import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../api';
import FoodWalkJourneyMap from './FoodWalkJourneyMap';
import { changeStatus, undoStatus, nextStop, progress, fallbackOrigin, point, distance, distanceToRoute,
  saveJourney, clearSaved } from './foodWalkJourneyState.mjs';
import './FoodWalkLiveJourney.css';

const EMPTY_ROUTE=[];
const MAX_ACCURACY=100;
const FRESH_MS=60_000;
const modeLabels={walking:'Walking',bike:'Motorbike',car:'Driving'};
const googleModes={walking:'walking',bike:'two-wheeler',car:'driving'};
const isFresh=gps=>gps && gps.accuracy<=MAX_ACCURACY && Date.now()-gps.timestamp<=FRESH_MS;
const errorText=e=> e.response?.status===429 ? 'Too many requests. Wait a minute and retry.' :
  e.response?.data?.error || 'Unable to connect. Check your internet and try again.';
const formatDistance=m=>Number.isFinite(m)?m<1000?`${Math.round(m)} m`:`${(m/1000).toFixed(1)} km`:'—';
const trustedLink=value=>{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}};
function mapsUrl(place,mode){
  const loc=point(place);if(!loc)return '#';
  const qs=new URLSearchParams({api:'1',destination:`${loc.latitude},${loc.longitude}`,travelmode:googleModes[mode]||'walking'});
  if(place.place_id)qs.set('destination_place_id',place.place_id);
  return 'https://www.google.com/maps/dir/?'+qs.toString();
}

export default function FoodWalkLiveJourney({initialJourney,onPause,onFinish}) {
  const [journey,setJourney]=useState(initialJourney);
  const [gps,setGps]=useState(null);
  const [gpsError,setGpsError]=useState('');
  const [gpsEnabled,setGpsEnabled]=useState(true);
  const [gpsAttempt,setGpsAttempt]=useState(0);
  const [clock,setClock]=useState(Date.now());
  const [storageWarning,setStorageWarning]=useState(false);
  const [route,setRoute]=useState(null);
  const [routeError,setRouteError]=useState('');
  const [routing,setRouting]=useState(false);
  const [requestId,setRequestId]=useState(0);
  const [focused,setFocused]=useState(null);
  const [details,setDetails]=useState({});
  const [detailLoading,setDetailLoading]=useState(false);
  const [detailError,setDetailError]=useState('');
  const gpsRef=useRef(null), routeRef=useRef(null), lastRequest=useRef(null);
  const currentRequest=useRef(0), detailRequest=useRef(null);
  const next=nextStop(journey), target=next||journey.end;
  const targetKey=next?.id||'destination';
  const counts=progress(journey);
  const fallback=useMemo(()=>fallbackOrigin(journey),[journey]);
  const fresh=Boolean(gps && gps.accuracy<=MAX_ACCURACY && clock-gps.timestamp<=FRESH_MS);
  const originLabel=route?.fromGps?'Your GPS position': 'Planned location (GPS not used)';
  const routeBelongs=route?.targetKey===targetKey;
  const shownRoute=routeBelongs?route:null;

  useEffect(()=>{
    if(Date.now()>=journey.expiresAt){clearSaved();setStorageWarning(true);return;}
    setStorageWarning(!saveJourney(journey));
  },[journey]);
  useEffect(()=>{
    const t=setInterval(()=>setClock(Date.now()),10000);
    const expire=setTimeout(()=>{clearSaved();setStorageWarning(true);},Math.max(0,journey.expiresAt-Date.now()));
    return ()=>{clearInterval(t);clearTimeout(expire);};
  },[journey.expiresAt]);

  useEffect(()=>{
    if(!gpsEnabled)return;
    if(!navigator.geolocation){setGpsError('This browser does not support location.');return;}
    let alive=true;
    const watch=navigator.geolocation.watchPosition(({coords,timestamp})=>{
      if(!alive)return;
      const loc=point(coords);
      if(!loc||!Number.isFinite(coords.accuracy))return;
      const fix={...loc,accuracy:coords.accuracy,timestamp:timestamp||Date.now()};
      gpsRef.current=fix;setGps(fix);setClock(Date.now());setGpsError('');
    },err=>{
      if(!alive)return;
      gpsRef.current=null;setGps(null);
      setGpsError(err.code===1?'Location permission denied. Enable GPS in your browser and retry.':'GPS unavailable. Try again outdoors or use Google Maps.');
    },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
    return ()=>{alive=false;navigator.geolocation.clearWatch(watch);};
  },[gpsEnabled,gpsAttempt]);

  // Fetch one leg only. Abort the old leg immediately when target changes.
  useEffect(()=>{
    const controller=new AbortController();
    const seq=++currentRequest.current;
    const fix=gpsRef.current;
    const fromGps=isFresh(fix);
    const origin=point(fromGps?fix:fallback);
    const destination=point(target);
    if(!origin||!destination){setRouteError('This stop is missing a valid location.');setRoute(null);setRouting(false);return;}
    lastRequest.current={at:Date.now(),targetKey,origin,fromGps};
    routeRef.current=null;
    setRoute(null);setRouteError('');setRouting(true);
    api.post('/foodwalk/journey-route/',{origin,destination,travel_mode:journey.travelMode},
      {signal:controller.signal,timeout:22000}).then(({data})=>{
      if(controller.signal.aborted||seq!==currentRequest.current)return;
      if(!Array.isArray(data?.route?.coordinates) || !data.route.coordinates.every(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]))) {
        throw new Error('Invalid route geometry');
      }
      const result={...data,targetKey,origin,fromGps};
      routeRef.current=result;setRoute(result);
    }).catch(e=>{
      if(controller.signal.aborted||seq!==currentRequest.current)return;
      setRouteError(errorText(e));
    }).finally(()=>{if(!controller.signal.aborted&&seq===currentRequest.current)setRouting(false);});
    return ()=>controller.abort();
  },[targetKey,target,fallback,requestId,journey.travelMode]);

  // Throttle movement-driven refreshes. Target changes and manual refresh are immediate.
  useEffect(()=>{
    if(!fresh||!gps)return;
    const last=lastRequest.current;
    if(!last||last.targetKey!==targetKey)return;
    if(!last.fromGps){setRequestId(v=>v+1);return;}
    if(Date.now()-last.at<30000)return;
    const coords=routeRef.current?.route?.coordinates;
    const offRoute=coords?.length>1 && distanceToRoute(gps,coords)>Math.max(65,1.5*gps.accuracy);
    if(offRoute||distance(gps,last.origin)>250)setRequestId(v=>v+1);
  },[gps,fresh,clock,targetKey]);

  useEffect(()=>()=>detailRequest.current?.abort(),[]);
  function showDetails(id) {
    const place=journey.stops.find(p=>p.id===id);
    if(!place)return;
    setFocused(id);setDetailError('');
    detailRequest.current?.abort();
    if(details[id]){setDetailLoading(false);return;}
    const controller=new AbortController();detailRequest.current=controller;setDetailLoading(true);
    api.post('/foodwalk/journey-stops/',{ids:[id],details:true},{signal:controller.signal,timeout:22000})
      .then(({data})=>{if(!controller.signal.aborted)setDetails(d=>({...d,[id]:{...place,...data.places[0]}}));})
      .catch(e=>{if(!controller.signal.aborted)setDetailError(errorText(e));})
      .finally(()=>{if(!controller.signal.aborted)setDetailLoading(false);});
  }

  function update(id,status) {
    setJourney(j=>changeStatus(j,id,status));
    detailRequest.current?.abort();setFocused(null);
  }
  function finish() {
    if(counts.pending!==0)return;
    if(!window.confirm('Finish this Food Walk and clear its saved journey?'))return;
    clearSaved();onFinish?.();
  }
  const focusedStop=journey.stops.find(p=>p.id===focused);
  const detail=details[focused]||focusedStop;
  const nearNext=next&&fresh&&distance(gps,next)<=Math.max(60,gps.accuracy);
  const laterStop=next&&fresh&&!nearNext?journey.stops.find(p=>p.id!==next.id&&journey.status[p.id]==='pending'&&distance(gps,p)<=Math.max(60,gps.accuracy)):null;

  return <main className="fj-page">
    <header className="fj-header">
      <div><div className="fj-brand">♨ FoodKindl · Food Walk</div><h1>Live Food Walk</h1><p>{modeLabels[journey.travelMode]} · Follow your stops at your own pace.</p></div>
      <button className="fj-secondary" type="button" onClick={()=>onPause(journey)}>Pause &amp; return to planner</button>
    </header>
    <section className="fj-summary" aria-label="Food Walk progress">
      <div><strong>{counts.visited} / {counts.total} visited</strong><span>{counts.skipped} skipped · {counts.pending} remaining</span></div>
      <progress value={counts.visited+counts.skipped} max={counts.total} aria-label="Stops resolved"/>
      <button type="button" className="fj-secondary" disabled={!journey.history.length} onClick={()=>setJourney(undoStatus)}>↶ Undo last action</button>
    </section>
    {storageWarning&&<p className="fj-notice">This session cannot be saved (storage unavailable or 24-hour expiry reached). Keep this tab open.</p>}
    <div className="fj-layout">
      <section className="fj-map-panel">
        <div className="fj-target">
          <span className="fj-kicker">{next?'NEXT FOOD STOP':'FINAL DESTINATION'}</span>
          <h2>{next?.name||journey.end.name||'Final destination'}</h2>
          <p aria-live="polite">{routing?'Calculating new route…':shownRoute?`${formatDistance(shownRoute.distance_m)} · about ${Math.ceil(shownRoute.duration_seconds/60)} min`:'Route not loaded'}</p>
          {shownRoute&&<small>Route calculated from: {originLabel}. Distance/time are estimates at last refresh.</small>}
          {routeError&&<p className="fj-notice" role="alert">{routeError}</p>}
          {nearNext&&<p className="fj-notice">You may be near this stop. Mark it visited only after you finish.</p>}
          {laterStop&&<p className="fj-notice">You may be near {laterStop.name}. Keep the current stop, or skip it if you are moving on.</p>}
          <div className="fj-actions">
            {next&&<><button type="button" className="fj-primary" onClick={()=>update(next.id,'visited')}>✓ Mark visited</button>
            <button type="button" className="fj-secondary" onClick={()=>update(next.id,'skipped')}>Skip stop →</button></>}
            {!next&&<button type="button" className="fj-primary" onClick={finish}>Finish Food Walk</button>}
            <button type="button" className="fj-secondary" disabled={routing} onClick={()=>setRequestId(v=>v+1)}>Refresh route</button>
            <a className="fj-secondary" href={mapsUrl(target,journey.travelMode)} target="_blank" rel="noreferrer">Google Maps navigation ↗</a>
          </div>
        </div>
        <FoodWalkJourneyMap stops={journey.stops} status={journey.status} activeId={next?.id} end={journey.end}
          gps={gps} route={shownRoute?.route?.coordinates||EMPTY_ROUTE}
          origin={shownRoute?.origin||fallback} onSelect={showDetails}/>
        <div className="fj-legend"><span>🟠 Next stop</span><span>🟤 Pending</span><span>🟢 Visited</span><span>⚪ Skipped</span><span>🔵 Your GPS</span></div>
        <div className="fj-gps">
          <strong>{gpsEnabled?(fresh?`GPS active (±${Math.round(gps.accuracy)} m)`:gps?'Waiting for a more accurate/recent GPS fix':'Finding your location…'):'GPS paused'}</strong>
          {gpsError&&<p role="status">{gpsError}</p>}
          <button className="fj-secondary" type="button" onClick={()=>{
            gpsRef.current=null;setGps(null);setGpsError('');
            if(gpsEnabled&&gpsError){setGpsAttempt(v=>v+1);}
            else setGpsEnabled(v=>!v);
          }}>{gpsEnabled&&gpsError?'Retry GPS':gpsEnabled?'Pause GPS':'Enable GPS'}</button>
          <small>Location is optional. Without a recent accurate fix, the route starts from the planned start or last marked visited stop. Keep the page open for updates; use Google Maps for full turn-by-turn navigation. Follow road signs and stop safely before using controls.</small>
        </div>
        {!!shownRoute?.steps?.length&&<details className="fj-steps"><summary>Directions for this leg</summary><ol>{shownRoute.steps.map((s,i)=><li key={i}>{s.instruction} <small>{formatDistance(s.distance_m)}</small></li>)}</ol></details>}
      </section>
      <aside className="fj-itinerary">
        <h2>Your stops</h2><p>GPS never automatically marks a restaurant visited.</p>
        {journey.stops.map((p,i)=>{
          const s=journey.status[p.id],active=p.id===next?.id;
          return <article className={`fj-stop fj-${active?'active':s}`} key={p.id}>
            <span className="fj-number">{s==='visited'?'✓':s==='skipped'?'×':i+1}</span>
            <div className="fj-stop-info"><strong>{p.name}</strong><small>{active?'Next stop':s==='pending'?'Upcoming':s==='visited'?'Visited':'Skipped'}</small>
              {s==='pending'&&<div className="fj-stop-actions"><button type="button" onClick={()=>update(p.id,'visited')}>Mark visited</button><button type="button" onClick={()=>update(p.id,'skipped')}>Skip</button></div>}
              <button type="button" className="fj-text-button" onClick={()=>showDetails(p.id)}>Restaurant details</button>
            </div>
          </article>;
        })}
        <article className="fj-stop"><span className="fj-number fj-destination">B</span><div className="fj-stop-info"><strong>{journey.end.name||'Final destination'}</strong><small>{counts.pending?'After food stops':'Next: final destination'}</small></div></article>
        {detail&&<section className="fj-details">
          <div className="fj-details-header"><h3>{detail.name}</h3><button type="button" onClick={()=>{detailRequest.current?.abort();setFocused(null);}}>Close</button></div>
          {detailLoading&&<p>Loading restaurant details…</p>}
          {detailError&&<p role="alert">{detailError} <button type="button" onClick={()=>showDetails(focused)}>Retry</button></p>}
          <dl>
            <dt>Type / cuisine</dt><dd>{[detail.category,detail.cuisine].filter(Boolean).join(' · ')||'Not specified'}</dd>
            <dt>Address</dt><dd>{detail.address||'Not available'}</dd>
            <dt>Contact</dt><dd>{detail.phone||'Not available'}</dd>
            <dt>Website</dt><dd>{trustedLink(detail.website)?<a href={trustedLink(detail.website)} target="_blank" rel="noreferrer">Visit website ↗</a>:'Not available'}</dd>
            <dt>Rating</dt><dd>{detail.rating!=null?`★ ${detail.rating}${detail.rating_count!=null?` (${detail.rating_count} ratings)`:''}`:'Not available'}</dd>
            <dt>Opening status</dt><dd>{detail.open_now===true?'Open now':detail.open_now===false?'Closed now':'Not available'}</dd>
            <dt>Vegetarian food</dt><dd>{detail.serves_vegetarian_food===true?'Reported available':detail.serves_vegetarian_food===false?'Not reported available':'Not specified'} · Confirm with restaurant.</dd>
          </dl>
          <a href={trustedLink(detail.google_maps_url)||mapsUrl(detail,journey.travelMode)} target="_blank" rel="noreferrer">Open on Google Maps ↗</a>
        </section>}
      </aside>
    </div>
  </main>;
}
