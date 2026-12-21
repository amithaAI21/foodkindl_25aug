import { useEffect, useMemo, useRef, useState } from "react";
import { loadGoogleMaps } from "../components/googleMaps";
import { pointOf, routePath, googleDirectionsUrl, filterAlongRoute } from "./foodWalkLogic.mjs";
import "./FoodWalkResponsive.css";

const markerLimit = 160;
const EMPTY_PLACES = [];
const EMPTY_LABELS = {};
function clearOverlays(items) {
  items.forEach(o => { window.google?.maps?.event?.clearInstanceListeners(o); o.setMap?.(null); });
}
const money = value => value!=null && value!=="" && Number.isFinite(Number(value)) && Number(value)>=0
  ? "₹"+Math.round(Number(value)).toLocaleString("en-IN")+" est." : "Price unavailable";

export default function ResponsiveFoodWalkMap({
  route, baseRoute, start, end, places: candidatePlaces = EMPTY_PLACES, selected: candidateSelected = EMPTY_PLACES, onToggle, focusedId, currentLocation, travelMode, searching = false, compact = false, markerLabels = EMPTY_LABELS, searchKind = "route"
}) {
  const element = useRef(null), map = useRef(null), baseOverlays = useRef([]), restaurantOverlays = useRef([]), info = useRef(null), markers = useRef(new Map());
  const toggleRef = useRef(onToggle), dataRef = useRef(null), fitRef = useRef(null);
  const [ready, setReady] = useState(false), [error, setError] = useState(""), [expanded, setExpanded] = useState(false);
  const [initializing, setInitializing] = useState(true);
  // Guard the renderer too. Use the base route, even while previewing a detour.
  const corridor = baseRoute ?? route;
  const places = useMemo(() => searching ? EMPTY_PLACES :
    (baseRoute != null || routePath(corridor).length > 1) ? filterAlongRoute(candidatePlaces, corridor) :
    candidatePlaces, [searching, corridor, baseRoute, candidatePlaces]);
  const selected = useMemo(() => {
    const byId = new Map(places.map(p => [String(p.id),p]));
    return candidateSelected.map(p => byId.get(String(p.id))).filter(Boolean);
  },[places,candidateSelected]);
  const selectedIds = new Set(selected.map(p => String(p.id)));
  toggleRef.current = onToggle;
  dataRef.current = {route,start,end,places,selected,currentLocation};

  useEffect(() => {
    let cancelled = false, observer = null, frame = 0;
    setInitializing(true);
    loadGoogleMaps().then(gm => {
      if (cancelled || !element.current) return;
      map.current = new gm.Map(element.current, {
        center: pointOf(start) || {lat:12.9716,lng:77.5946},
        zoom: 12, gestureHandling:"cooperative", mapTypeControl:true, streetViewControl:false,
        fullscreenControl:false, zoomControl:true, clickableIcons:true,
        ...(import.meta.env.VITE_GOOGLE_MAP_ID ? {mapId:import.meta.env.VITE_GOOGLE_MAP_ID} : {})
      });
      info.current = new gm.InfoWindow();
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(() => {
          cancelAnimationFrame(frame);
          frame=requestAnimationFrame(() => {
            if(!map.current || !element.current?.clientWidth || !element.current?.clientHeight) return;
            const center=map.current.getCenter();
            gm.event.trigger(map.current,"resize");
            if(center) map.current.setCenter(center);
          });
        });
        observer.observe(element.current);
      }
      setReady(true);
    }).catch(e => { if(!cancelled)setError(e?.message || "Google Maps could not load."); })
      .finally(()=>{if(!cancelled)setInitializing(false);});
    return () => {
      cancelled=true; observer?.disconnect(); cancelAnimationFrame(frame); info.current?.close();
      clearOverlays(baseOverlays.current); clearOverlays(restaurantOverlays.current);
      baseOverlays.current=[]; restaurantOverlays.current=[]; markers.current.clear(); map.current=null;
    };
  }, []);

  const fit = () => {
    const gm=window.google?.maps, m=map.current, d=dataRef.current;
    if(!gm || !m || !d) return;
    const path=routePath(d.route), bounds=new gm.LatLngBounds();
    const points=(path.length ? [...path,...d.selected.map(pointOf)] : [pointOf(d.start),pointOf(d.end),pointOf(d.currentLocation)]).filter(Boolean);
    if(!path.length) points.push(...d.places.filter(p=>pointOf(p)).slice(0,markerLimit).map(pointOf));
    points.forEach(p=>bounds.extend(p));
    if(points.length===1){m.setCenter(points[0]);m.setZoom(15);}
    else if(points.length>1)m.fitBounds(bounds,element.current?.clientWidth<600?32:48);
  };
  fitRef.current=fit;

  // Stage 1: draw the actual travel route and its endpoints first.
  // Restaurant selection does not remove or recreate this polyline.
  useEffect(()=>{
    if(!ready||!map.current)return;
    const gm=window.google.maps,m=map.current;
    clearOverlays(baseOverlays.current);
    baseOverlays.current=[];
    const path=routePath(route);
    if(path.length>1){
      baseOverlays.current.push(new gm.Polyline({map:m,path,strokeColor:"#fff",strokeOpacity:.95,strokeWeight:8,zIndex:1}));
      baseOverlays.current.push(new gm.Polyline({map:m,path,strokeColor:"#d95831",strokeOpacity:1,strokeWeight:5,zIndex:2}));
    }
    const marker=(position,label,color,title)=>{
      if(!position)return;
      baseOverlays.current.push(new gm.Marker({
        map:m,position,title,label:{text:label,color:"#fff",fontWeight:"bold"},
        icon:{path:gm.SymbolPath.CIRCLE,scale:13,fillColor:color,fillOpacity:1,strokeColor:"#fff",strokeWeight:2}, zIndex:20
      }));
    };
    if(searchKind==="near"){
      marker(pointOf(currentLocation)||pointOf(start),"●","#2876fa","Search location");
    }else{
      marker(path[0]||pointOf(start),"A","#267756","Starting point");
      marker(path.at(-1)||pointOf(end),"B","#334a62","Destination");
      marker(pointOf(currentLocation),"●","#2876fa","Current location");
    }
    return ()=>{clearOverlays(baseOverlays.current);baseOverlays.current=[];};
  },[ready,route,start,end,currentLocation,searchKind]);

  // Stage 2: add only eligible restaurant markers after the route gets a frame.
  useEffect(()=>{
    if(!ready||!map.current)return;
    const gm=window.google.maps,m=map.current;
    info.current?.close();
    clearOverlays(restaurantOverlays.current);
    restaurantOverlays.current=[];markers.current.clear();
    let firstFrame=0,secondFrame=0;
    function addMarker(point,label,color,title,place){
      if(!point)return;
      const marker=new gm.Marker({
        map:m,position:point,title,label:label?{text:String(label),color:"#fff",fontWeight:"bold"}:undefined,
        icon:{path:gm.SymbolPath.CIRCLE,scale:label?13:8,fillColor:color,fillOpacity:1,strokeColor:"#fff",strokeWeight:2},
        zIndex:label?10:3
      });
      restaurantOverlays.current.push(marker);
      if(!place)return;
      markers.current.set(String(place.id),marker);
      marker.addListener("click",()=>{
        const content=document.createElement("section");
        content.style.cssText="color:#252b24;background:#fff;min-width:190px;max-width:260px;font:13px/1.45 system-ui;padding:5px;";
        const line=(tag,text,css)=>{
          if(!text)return;const el=document.createElement(tag);el.textContent=text;
          if(css)el.style.cssText=css;content.append(el);return el;
        };
        const photo=place.photo_url||place.image_url||place.photoUrl;
        if(photo && /^(https?:\/\/|\/)/i.test(String(photo))){
          const img=document.createElement("img");img.src=photo;img.alt=place.name||"Restaurant";
          img.style.cssText="display:block;width:100%;height:96px;object-fit:cover;border-radius:7px;margin-bottom:8px";
          img.onerror=()=>img.remove();content.append(img);
        }
        line("strong",place.name||"Food stop","display:block;font-size:16px;line-height:1.25");
        line("div",[place.category,place.cuisine,place.rating!=null?"★ "+place.rating:""].filter(Boolean).join(" · "),"margin-top:5px");
        line("div",place.address,"color:#586458;margin-top:5px");
        const detour=searchKind==="near"&&Number.isFinite(place.nearby_distance_m)?Math.round(place.nearby_distance_m)+" m away":
          place.distance_from_route_km!=null&&Number.isFinite(Number(place.distance_from_route_km))?Math.round(Number(place.distance_from_route_km)*1000)+" m from route":"";
        line("div",[money(place.estimated_cost),detour].filter(Boolean).join(" · "),"margin-top:5px");
        line("div",place.open_now===true?"● Open now":place.open_now===false?"● Closed now":"Hours not confirmed","font-weight:600;color:"+(place.open_now===true?"#216749":"#75552f")+";margin-top:5px");
        const actions=document.createElement("div");actions.style.cssText="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px";
        if(toggleRef.current){
          const button=document.createElement("button");button.type="button";
          button.textContent=selectedIds.has(String(place.id))?"Remove stop":"+ Add stop";
          button.style.cssText="background:#216749;color:#fff;border:0;border-radius:7px;padding:10px;font:inherit;font-weight:700;cursor:pointer";
          button.onclick=()=>{toggleRef.current?.(place);info.current?.close();};actions.append(button);
        }
        const link=document.createElement("a");
        link.href=googleDirectionsUrl({destination:place,mode:travelMode,navigation:true});
        link.target="_blank";link.rel="noopener noreferrer";link.textContent="Navigate here ↗";
        link.style.cssText="display:inline-block;color:#216749;background:#edf3e9;border-radius:7px;text-decoration:none;padding:10px;font-weight:700";
        actions.append(link);content.append(actions);
        info.current.setContent(content);info.current.open({map:m,anchor:marker});
      });
    }
    firstFrame=requestAnimationFrame(()=>{
      secondFrame=requestAnimationFrame(()=>{
        if(!map.current||map.current!==m)return;
        const important=places.filter(p=>selectedIds.has(String(p.id))||String(p.id)===String(focusedId?.id));
        const rest=places.filter(p=>!important.includes(p));
        [...important,...rest].slice(0,markerLimit+important.length).forEach(p=>{
          const index=selected.findIndex(s=>String(s.id)===String(p.id));
          const label=markerLabels[String(p.id)]??(index>=0?(compact?"S"+(index+1):index+1):"");
          addMarker(pointOf(p),label,index>=0?"#d96336":"#267756",p.name,p);
        });
        const focused=markers.current.get(String(focusedId?.id));
        if(focused){
          m.panTo(focused.getPosition());m.setZoom(Math.max(m.getZoom()||0,15));
          gm.event.trigger(focused,"click");
        }
      });
    });
    return ()=>{
      cancelAnimationFrame(firstFrame);cancelAnimationFrame(secondFrame);
      info.current?.close();clearOverlays(restaurantOverlays.current);
      restaurantOverlays.current=[];markers.current.clear();
    };
  },[ready,route,places,selected,travelMode,focusedId,markerLabels,searchKind,compact]);

  useEffect(()=>{if(ready)fitRef.current?.();},[ready,route,start,end]);
  useEffect(()=>{if(ready&&!routePath(route).length&&places.length)fitRef.current?.();},[ready,route,places]);
  // Enlarging the map must never lock the browser body or trap page scrolling.
  return <div className="fw-map-shell" style={{width:"100%",minWidth:0,position:"relative",display:"block"}}>
    <div className="fw-map-toolbar-v2" style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,padding:"9px 0",position:"relative"}}>
      <button type="button" className="fwd-outline" disabled={!ready} onClick={()=>fitRef.current?.()}>{searchKind==="near"?"Fit results":"Fit route"}</button>
      <button type="button" className="fwd-outline" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?"Smaller map":"Enlarge map"}</button>
      {places.length>markerLimit&&<small>Map shows nearby/selected markers. All {places.length} options are in the list below.</small>}
    </div>
    {(initializing||searching)&&<div role="status" className="fw-map-status-v2" style={{display:"flex",alignItems:"center",gap:8,padding:"10px 12px",minHeight:40,margin:"0 0 8px",background:"#f8e9d9",color:"#624326",borderRadius:8}}>
      <span className="fwd-spinner" aria-hidden="true"/><span>{initializing?"Loading Google Maps…":searchKind==="near"?"Finding nearby restaurants…":"Building route…"}</span>
    </div>}
    {error&&<p className="fwd-error" role="alert">{error}</p>}
    <div ref={element} className="fw-map-canvas-v2" aria-label="Interactive Food Walk map"
      style={{width:"100%",height:expanded?"clamp(420px,76vh,780px)":compact?"clamp(260px,34vh,360px)":"clamp(320px,52vh,540px)",minHeight:compact?260:320,background:"#e8e6dc",borderRadius:12,overflow:"hidden",position:"relative",display:"block"}}/>
    <div className="fw-map-legend-v2" style={{display:"flex",gap:16,flexWrap:"wrap",alignItems:"center",padding:"10px 0",fontSize:12}}>
      <span><b style={{color:"#267756"}}>●</b> Restaurant</span>
      <span><b style={{color:"#d96336"}}>●</b> Selected stop</span>
      <span><b style={{color:"#2876fa"}}>●</b> Your location</span>
      {!compact&&<span>Tap a pin for details. Use two fingers on touchscreens to move the map.</span>}
    </div>
  </div>;
}
