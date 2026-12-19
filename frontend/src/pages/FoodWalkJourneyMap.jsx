import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '../components/googleMaps';
import { point } from './foodWalkJourneyState.mjs';

const toLatLng = p => { const x=point(p); return x ? {lat:x.latitude,lng:x.longitude} : null; };
export default function FoodWalkJourneyMap({ stops, status, activeId, end, gps, route, origin, onSelect }) {
  const container=useRef(null), map=useRef(null), maps=useRef(null);
  const overlays=useRef([]), routeLine=useRef(null), gpsMarker=useRef(null), accuracyCircle=useRef(null);
  const selectRef=useRef(onSelect); selectRef.current=onSelect;
  const [ready,setReady]=useState(false), [error,setError]=useState('');
  useEffect(()=>{
    let alive=true;
    loadGoogleMaps().then(g=>{
      if (!alive || !container.current) return;
      maps.current=g;
      map.current=new g.Map(container.current,{center:toLatLng(origin)||{lat:12.9716,lng:77.5946},zoom:15,
        mapTypeControl:false,streetViewControl:false,fullscreenControl:true,gestureHandling:'cooperative'});
      setReady(true);
    }).catch(()=>{if(alive)setError('Google Maps could not load. You can still use the stop list.');});
    return ()=>{
      alive=false;
      overlays.current.forEach(o=>{maps.current?.event.clearInstanceListeners(o);o.setMap(null);});
      overlays.current=[];
      routeLine.current?.setMap(null); gpsMarker.current?.setMap(null); accuracyCircle.current?.setMap(null);
      routeLine.current=null;gpsMarker.current=null;accuracyCircle.current=null;
      if(map.current)maps.current?.event.clearInstanceListeners(map.current);
      map.current=null;
    };
  },[]);

  useEffect(()=>{
    if(!ready||!map.current)return;
    const g=maps.current;
    overlays.current.forEach(m=>{g.event.clearInstanceListeners(m);m.setMap(null);});
    overlays.current=[];
    function marker(place,label,color,title,click,zIndex){
      const position=toLatLng(place);if(!position)return;
      const m=new g.Marker({map:map.current,position,title,zIndex,
        label:{text:label,color:'#fff',fontWeight:'bold',fontSize:'13px'},
        icon:{path:g.SymbolPath.CIRCLE,scale:15,fillColor:color,fillOpacity:1,strokeColor:'#fff',strokeWeight:2.5}});
      if(click)m.addListener('click',click);
      overlays.current.push(m);
    }
    stops.forEach((p,i)=>{
      const s=status[p.id],active=p.id===activeId;
      marker(p,s==='visited'?'✓':s==='skipped'?'×':String(i+1),
        s==='visited'?'#16866b':s==='skipped'?'#78818c':active?'#e65c37':'#806646',
        `${i+1}. ${p.name} · ${s==='pending'&&active?'next stop':s}`,()=>selectRef.current?.(p.id),active?120:80);
    });
    marker(end,'B','#375bd4','Final destination',null,100);
  },[ready,stops,status,activeId,end]);

  // Update the line and fit on a new leg, not on each GPS fix.
  useEffect(()=>{
    if(!ready||!map.current)return;
    const g=maps.current;
    routeLine.current?.setMap(null); routeLine.current=null;
    const path=(route||[]).map(([lng,lat])=>({lng,lat})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lng));
    if(path.length>1) routeLine.current=new g.Polyline({map:map.current,path,strokeColor:'#e65c37',
      strokeOpacity:1,strokeWeight:6,zIndex:10});
    const bounds=new g.LatLngBounds();
    path.forEach(p=>bounds.extend(p));
    const a=toLatLng(origin), b=toLatLng(stops.find(p=>p.id===activeId)||end);
    if(a)bounds.extend(a);if(b)bounds.extend(b);
    if(!bounds.isEmpty() && (path.length>1 || (a&&b&&(a.lat!==b.lat||a.lng!==b.lng))))map.current.fitBounds(bounds,60);
    else if(b||a){map.current.setCenter(b||a);map.current.setZoom(16);}
  },[ready,route,activeId,origin,stops,end]);

  useEffect(()=>{
    if(!ready||!map.current)return;
    const g=maps.current, pos=toLatLng(gps);
    if(!pos){gpsMarker.current?.setMap(null);accuracyCircle.current?.setMap(null);return;}
    if(!gpsMarker.current)gpsMarker.current=new g.Marker({position:pos,map:map.current,title:'Your approximate location',
      zIndex:200,icon:{path:g.SymbolPath.CIRCLE,scale:8,fillColor:'#287cff',fillOpacity:1,strokeColor:'#fff',strokeWeight:3}});
    else {gpsMarker.current.setMap(map.current);gpsMarker.current.setPosition(pos);}
    if(!accuracyCircle.current)accuracyCircle.current=new g.Circle({map:map.current,center:pos,radius:gps.accuracy||0,
      strokeColor:'#287cff',strokeWeight:1,strokeOpacity:.6,fillColor:'#287cff',fillOpacity:.12,clickable:false});
    else {accuracyCircle.current.setMap(map.current);accuracyCircle.current.setCenter(pos);accuracyCircle.current.setRadius(gps.accuracy||0);}
  },[ready,gps]);

  return <div className="fj-map-wrap">
    {error&&<p role="alert">{error}</p>}
    {!ready&&!error&&<p role="status">Loading map…</p>}
    <div className="fj-map" ref={container} role="region" aria-label="Live food walk map"/>
    <button type="button" className="fj-center" disabled={!ready||!gps} onClick={()=>{map.current?.panTo(toLatLng(gps));map.current?.setZoom(17);}}>⌖ My location</button>
  </div>;
}
