import { ArrowLeft, FileText, UserCheck, Users, ShieldCheck, Utensils, Copyright, AlertTriangle, Ban, Gavel, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

const sections = [
  [UserCheck, 'Your account', 'Meet age and consent requirements. Use accurate details, keep your account secure and report unauthorised access. Verification does not guarantee safety.'],
  [Users, 'Respect others', 'Respect boundaries and dietary choices. No harassment, discrimination, fake profiles, scams, spam, harmful content, scraping or unauthorised access. Follow community rules and the law.'],
  [ShieldCheck, 'Meet safely', 'Meet in public initially and tell someone you trust. Respect gathering restrictions and eligibility. Leave unsafe situations and report or block users.'],
  [Utensils, 'Food & AI safety', 'Share allergy information and follow food hygiene practices. Check AI recipes before use. FoodKindl does not normally inspect or certify member-provided food.'],
  [Copyright, 'Your content', 'You own your original posts and allow us to host and share them through the service according to your settings and law. Respect others’ privacy, copyright and FoodKindl’s brand and software.'],
  [AlertTriangle, 'Our role', 'We connect people; we are not normally the host, food provider or emergency service. Members make their own decisions. Where law permits, we are not liable for losses solely outside our direct control. Your legal rights remain.'],
  [Ban, 'Community safety', 'Report unsafe behaviour or content. We may investigate, remove content, restrict features or suspend or terminate accounts for violations.'],
  [Gavel, 'Legal & updates', 'Indian law applies, subject to mandatory rights. Features may change or end without guaranteed availability. We may update these terms and communicate significant changes.'],
];

export default function TermsOfUse() {
  return (
    <main className="fk-terms-compact">
      <Link to="/" className="fkt-back"><ArrowLeft size={18} aria-hidden="true" /> Back to Homepage</Link>
      <header className="fkt-hero">
        <FileText size={26} aria-hidden="true" />
        <h1>Terms of <span>Use</span></h1>
        <p>Connect responsibly. Respect everyone.</p>
        <small>Effective: 19 August 2026</small>
      </header>
      <p className="fkt-notice">FoodKindl is operated by KnightnKindle Pvt Ltd. By using FoodKindl, you agree to these Terms, our <Link to="/privacy">Privacy Policy</Link> and <Link to="/community-guidelines">Community Guidelines</Link>. If you disagree, do not use FoodKindl.</p>
      <section className="fkt-grid" aria-label="Terms of Use details">
        {sections.map(([Icon, title, text]) => (
          <article key={title} className="fkt-item">
            <div className="fkt-icon"><Icon size={20} aria-hidden="true" /></div>
            <div><h2>{title}</h2><p>{text}</p></div>
          </article>
        ))}
      </section>
      <footer className="fkt-footer">
        <Link to="/contact" className="fkt-contact"><Mail size={17} aria-hidden="true" /> Contact FoodKindl</Link>
        <nav aria-label="Related policies"><Link to="/privacy">Privacy Policy</Link><Link to="/community-guidelines">Community Guidelines</Link><Link to="/safety">Safety Centre</Link></nav>
        <small>© 2026 KnightnKindle Pvt Ltd · Operator of FoodKindl</small>
      </footer>
      <style>{`
        .fk-terms-compact { width:100%; max-width:1240px; margin:0 auto; padding:8px 24px; position:relative; color:#fff5eb; box-sizing:border-box; }
        .fk-terms-compact * { box-sizing:border-box; }
        .fk-terms-compact a { color:#ff873e; }
        .fk-terms-compact .fkt-back { position:absolute; top:8px; left:24px; display:inline-flex; align-items:center; gap:8px; padding:8px 14px; border:1px solid #80502e; border-radius:8px; background:#25180f; font-size:14px; text-decoration:none; }
        .fk-terms-compact .fkt-hero { text-align:center; margin:0; padding:0 190px 10px; min-height:0; }
        .fkt-hero > svg { color:#ff873e; display:block; margin:0 auto; }
        .fkt-hero h1 { font-size:clamp(28px,3vw,38px); line-height:1.2; margin:3px 0; color:#fff5eb; }
        .fkt-hero h1 span { color:#ff873e; }
        .fkt-hero p { margin:5px 0; color:#d4c5b8; font-size:15px; }
        .fkt-hero small,.fkt-footer small { color:#b9a99b; font-size:13px; }
        .fkt-notice { margin:0 0 12px; padding:12px 16px; background:#24180f; border:1px solid #63402b; border-radius:10px; font-size:14px; line-height:1.6; color:#e1d3c6; }
        .fkt-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 24px; padding:4px 20px; border:1px solid #63402b; border-radius:16px; background:linear-gradient(135deg,#21170f,#14100c); }
        .fkt-item { display:flex; align-items:flex-start; gap:12px; padding:14px 0; border-bottom:1px solid rgba(255,135,62,.15); min-width:0; }
        .fkt-item:nth-last-child(-n+2) { border-bottom:0; }
        .fkt-icon { display:grid; place-items:center; flex-shrink:0; width:36px; height:36px; border-radius:9px; background:#392317; color:#ff873e; }
        .fkt-item h2 { margin:0 0 5px; font-size:16px; line-height:1.4; color:#fff5eb; }
        .fkt-item p { margin:0; font-size:14px; line-height:1.6; color:#d4c5b8; overflow-wrap:anywhere; }
        .fk-terms-compact .fkt-footer { text-align:center; margin:0; padding:14px 0 4px; border:0; background:none; }
        .fk-terms-compact .fkt-contact { display:inline-flex; align-items:center; gap:8px; padding:10px 20px; border-radius:8px; background:#ff873e; color:#160c06; font-weight:700; text-decoration:none; font-size:14px; }
        .fkt-footer nav { display:flex; flex-wrap:wrap; justify-content:center; gap:8px 18px; margin:10px 0; font-size:13px; }
        .fk-terms-compact a:focus-visible { outline:2px solid #ff873e; outline-offset:4px; }
        @media(max-width:768px) { .fk-terms-compact { padding:12px 16px; } .fkt-grid { grid-template-columns:1fr; padding:4px 14px; } .fkt-item:nth-last-child(2) { border-bottom:1px solid rgba(255,135,62,.15); } .fkt-item p { font-size:15px; } .fk-terms-compact .fkt-back { position:static; } .fk-terms-compact .fkt-hero { padding:8px 0 12px; } }
      `}</style>
    </main>
  );
}
