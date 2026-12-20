import "./InvestorDashboard.css";
import api from "../api";
import InvestorCommunityMeter from "../components/InvestorCommunityMeter";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Users,
  Store,
  Activity,
  HeartHandshake,
  Leaf,
  ChefHat,
  MapPin,
  Utensils,
  Sparkles,
  Flag,
  Coins,
  ShoppingBasket,
  Ticket,
  Building2,
  Star,
  Heart,
  UserRound,
  ShieldCheck,
  Linkedin
} from "lucide-react";

const products = [[MapPin,'Food Walk','Discover local food experiences.'],[Utensils,'Dine & Connect','Meet, eat and connect.'],[ChefHat,'Cook Together','Share meals and traditions.'],[Sparkles,'AI Kitchen','Discover recipes and missing ingredients.']];
const revenue = [[ShoppingBasket,'AI Kitchen commerce','Affiliate fees on eligible ingredient orders via grocery partners such as Instamart or Blinkit.'],[Store,'Restaurant partnerships','Member discounts and agreed fees on verified referrals.'],[Ticket,'Paid experiences','Service fees on guided food walks and cooking events.'],[Building2,'Corporate experiences','Paid team-building and employee engagement.'],[Star,'Premium & promotions','Optional memberships, sponsored listings and brand campaigns.']];
const roadmap = [['MVP','Core experiences','Current stage'],['Bengaluru pilot','Member adoption and restaurant discounts','Next'],['Monetisation','Commerce, referrals and paid experiences','Planned'],['Expansion','Nadan marketplace and food rescue','Future']];
const metrics = [[Users,'Registered members','registered_members'],[Store,'Registered restaurants','registered_restaurants'],[Activity,'Monthly active users','monthly_active_users']];

export default function InvestorDashboard(){
 const [stats,setStats]=useState(null); const [error,setError]=useState(false); const [updated,setUpdated]=useState(null);
 useEffect(()=>{let alive=true; let controller; let busy=false; async function load(){if(busy)return;busy=true;controller=new AbortController();try{const {data:d}=await api.get("/investor/stats/",{signal:controller.signal});if(!metrics.every(([, ,k])=>Number.isSafeInteger(d[k])&&d[k]>=0))throw Error('Invalid metrics');if(alive){setStats(d);setUpdated(new Date());setError(false);}}catch(e){if(alive&&e.name!=='AbortError')setError(true);}finally{busy=false;}}load();const timer=setInterval(load,60000);return()=>{alive=false;clearInterval(timer);controller?.abort();};},[]);
 return <main className="fki">
 <header className="fki-nav"><Link to="/" className="fki-back"><ArrowLeft size={17}/> Homepage</Link><strong>FoodKindl<span> · Investor Dashboard</span></strong><nav>{[['Overview','overview'],['Market','market'],['Product','product'],['Business','business'],['Impact','impact'],['Traction','traction'],['Community','community'],['Roadmap','roadmap']].map(([t,id])=><a key={id} href={'#'+id}>{t}</a>)}</nav><Link className="fki-btn" to="/contact">Request Investor Deck <ArrowRight size={15}/></Link></header>
 <section id="overview" className="fki-hero"><div><h1>Building a more connected world <em>through food.</em></h1><p>A purpose-driven platform connecting food discovery, real-world social experiences and local food economies.</p><div className="fki-actions"><Link className="fki-btn" to="/contact">Request Pitch Deck <ArrowRight size={16}/></Link><a className="fki-outline" href="#founder">Meet the Founder</a></div></div></section>
 <section className="fki-values">{[[HeartHandshake,'Human connection','Bring people together.'],[Users,'Intergenerational inclusion','Connect across generations.'],[ShieldCheck,'Purposeful community','Encourage responsible sharing.'],[Store,'Local economic impact','Support local food businesses.']].map(([I,t,d])=><div key={t}><I/><span><b>{t}</b><small>{d}</small></span></div>)}</section>
 <div className="fki-grid">
 <div className="fki-section-intro"><span>INVESTOR OVERVIEW</span><h2>FoodKindl at a glance</h2><p>Platform traction, community feedback and our path forward.</p></div>
 <section className="fki-card fki-snapshot"><h2><Flag/> Company snapshot</h2><div className="fki-mini">{[['MVP','Product stage'],['Bengaluru','Initial target market'],['4 experiences','Core ecosystem'],['B2C + B2B','Proposed business model']].map(([t,d])=><div key={t}><b>{t}</b><small>{d}</small></div>)}</div></section>
 <section className="fki-card fki-traction" id="traction"><h2><Activity/> Live platform traction</h2><div className="fki-metrics">{metrics.map(([I,t,k])=><div key={k}><I/><strong>{stats?stats[k].toLocaleString('en-IN'):'—'}</strong><span>{t}</span></div>)}</div><small role="status">{error?(stats?'Refresh failed · showing last available figures':'Live statistics unavailable'):updated?'Updated '+updated.toLocaleString('en-IN')+' · refreshes every minute':'Loading live statistics…'}</small><small>Active members: distinct registered members active in the last 30 days.</small></section>
 <InvestorCommunityMeter />
 <section className="fki-card fki-future"><h2><Leaf/> Future scope</h2><div className="fki-item"><Leaf/><div><b>Nadan marketplace</b><small>Regional ingredients and local producers.</small></div></div><div className="fki-item"><Heart/><div><b>Food for Good</b><small>Safe surplus food donations to verified charities.</small></div></div></section><section className="fki-card fki-market" id="market"><h2><Heart/> The opportunity</h2><h3>Food is a universal way to connect.</h3><p>Address social isolation, create meaningful experiences across generations and help independent food businesses reach new customers.</p><p>Our goal is to make everyday food experiences more social and inclusive.</p></section>
 <section className="fki-card fki-product" id="product"><h2><ChefHat/> One connected ecosystem</h2><div className="fki-mini">{products.map(([I,t,d])=><div key={t}><I/><b>{t}</b><small>{d}</small></div>)}</div></section>
 <section className="fki-card fki-business" id="business"><h2><Coins/> Business model</h2><small>Proposed revenue channels · subject to agreements</small>{revenue.map(([I,t,d])=><div className="fki-item" key={t}><I/><div><b>{t}</b><small>{d}</small></div></div>)}</section>
 <section className="fki-card fki-impact" id="impact"><h2><Leaf/> Social impact & future scope</h2><div className="fki-item"><HeartHandshake/><div><b>Human connection</b><small>Reduce isolation and preserve culinary heritage.</small></div></div><div className="fki-item"><Users/><div><b>Intergenerational inclusion</b><small>Bring younger and older adults together.</small></div></div><div className="fki-item"><Heart/><div><b>Food for Good</b><small>Future safe surplus-food redistribution to orphanages and verified charities, with food safety and collection checks.</small></div></div></section>
 <section className="fki-card fki-road" id="roadmap"><h2><Flag/> Product roadmap</h2><div className="fki-steps">{roadmap.map(([t,d,s],i)=><div key={t}><span>{i+1}</span><b>{t}</b><small>{d}</small><em>{s}</em></div>)}</div></section>
 <section
  className="fki-card fki-founder"
  id="founder"
>
  <h2>
    <UserRound /> Meet the founder
  </h2>

  <div className="fki-founder-profile">

    <div className="fki-founder-photo-area">

      <img
        src="/images/amitha.webp"
        alt="Amitha, Founder of FoodKindl"
        className="fki-founder-photo"
        loading="lazy"
      />

      <a
        href="https://www.linkedin.com/in/amithaelizaraju/"
        target="_blank"
        rel="noopener noreferrer"
        className="fki-founder-linkedin"
      >
        <Linkedin size={16} />
        LinkedIn Profile
      </a>

    </div>

    <div className="fki-founder-about">

      <span className="fki-founder-eyebrow">
        THE PEOPLE BEHIND FOODKINDL
      </span>

      <h3>Amitha</h3>

      <strong className="fki-founder-role">
        Founder · Technology & Product
      </strong>

      <p>
        Amitha is the founder and technology architect
        behind FoodKindl, leading its product engineering,
        platform development and technology strategy.
      </p>

      <p>
        Her vision is to leverage technology to foster
        meaningful human connections, bridge generational
        gaps and create an inclusive food ecosystem that
        brings people together through food.
      </p>

      <div className="fki-founder-tags">
        <span>Product Development</span>
        <span>Technology</span>
        <span>Social Innovation</span>
      </div>

    </div>
  </div>
</section>
 </div><footer className="fki-footer"><strong>FoodKindl.</strong><span>Invest in a more connected future.</span><Link className="fki-btn" to="/contact">Request Investor Deck <ArrowRight size={15}/></Link></footer>
 </main>;
}