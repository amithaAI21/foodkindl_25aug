import { ArrowLeft, ShieldCheck, Users, HeartHandshake, Utensils, UserCheck, Camera, Ban } from 'lucide-react';
import { Link } from 'react-router-dom';

const sections = [
  { icon: HeartHandshake, title: 'Be kind & inclusive', text: 'Respect everyone. No bullying, threats, harassment or discrimination.' },
  { icon: UserCheck, title: 'Be genuine', text: 'Use accurate profile details. No fake identities.' },
  { icon: Users, title: 'Respect boundaries', text: 'Respect personal space, culture and gathering rules. Meet in public first and tell someone you trust.' },
  { icon: Camera, title: 'Share responsibly', text: 'No harmful or illegal content. Ask permission before sharing private details or photos of others.' },
  { icon: Ban, title: 'No spam or scams', text: 'Avoid fraud, misleading offers and unwanted promotions.' },
  { icon: Utensils, title: 'Keep food safe', text: 'Follow hygiene practices, disclose ingredients and respect allergies and dietary restrictions.' },
];

export default function CommunityGuidelines() {
  return (
    <main className="fk-guides">
      <header className="fk-guides-header">
        <Link to="/" className="fk-guides-back"><ArrowLeft size={18} aria-hidden="true" /> Back to Homepage</Link>
        <div className="fk-guides-title">
          <HeartHandshake size={30} aria-hidden="true" />
          <h1>Community <span>Guidelines</span></h1>
          <p>Be kind. Be respectful. Connect through food.</p>
        </div>
      </header>
      <section className="fk-guides-grid" aria-label="Community guidelines">
        {sections.map(({ icon: Icon, title, text }) => (
          <article key={title}>
            <div className="fk-guides-icon"><Icon size={21} aria-hidden="true" /></div>
            <div><h2>{title}</h2><p>{text}</p></div>
          </article>
        ))}
      </section>
      <section className="fk-guides-emergency">
        <ShieldCheck size={23} aria-hidden="true" />
        <div><h2>Community safety</h2><p>Leave and report unsafe situations. Violations may lead to warnings, content removal, restrictions, suspension or account termination. Safety cannot be guaranteed.</p></div>
      </section>
      <footer className="fk-guides-footer">
        <Link className="fk-guides-contact" to="/contact">Report a Concern</Link>
        <p>These guidelines may change as FoodKindl grows.</p>
        <nav aria-label="Related policies"><Link to="/privacy">Privacy Policy</Link><Link to="/safety">Safety Centre</Link><Link to="/terms">Terms of Use</Link></nav>
        <small>© 2026 KnightnKindle Pvt Ltd</small>
      </footer>
      <style>{`
        .fk-guides{width:100%;max-width:1200px;margin:0 auto;padding:10px 24px 16px;color:#fff5eb;box-sizing:border-box}
        .fk-guides *{box-sizing:border-box}
        .fk-guides-header{position:relative;padding:0 0 16px;margin:0;min-height:0}
        .fk-guides-back{position:absolute;top:0;left:0;display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border:1px solid #80502e;border-radius:8px;background:#25180f;color:#ff873e;text-decoration:none;font-size:13px;font-weight:600}
        .fk-guides-title{text-align:center;margin:0 auto;max-width:60%}
        .fk-guides-title>svg{color:#ff873e;display:block;margin:0 auto 3px}
        .fk-guides-title h1{font-size:clamp(26px,3vw,36px);line-height:1.2;margin:3px 0;color:#fff5eb}
        .fk-guides-title h1 span{color:#ff873e}
        .fk-guides-title p{font-size:14px;color:#d4c5b8;margin:4px 0}
        .fk-guides-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px;background:linear-gradient(135deg,#21170f,#14100c);border:1px solid #62402b;border-radius:14px;padding:4px 18px;margin:0}
        .fk-guides-grid article{display:flex;align-items:flex-start;gap:12px;padding:13px 0;border-bottom:1px solid #493427;min-width:0}
        .fk-guides-grid article:nth-last-child(-n+2){border-bottom:0}
        .fk-guides-icon{display:grid;place-items:center;width:36px;height:36px;flex-shrink:0;background:#392317;color:#ff873e;border-radius:9px}
        .fk-guides h2{font-size:15px;line-height:1.4;margin:0 0 4px;color:#fff5eb}
        .fk-guides-grid p,.fk-guides-emergency p{font-size:14px;line-height:1.5;margin:0;color:#d4c5b8;overflow-wrap:anywhere}
        .fk-guides-emergency{display:flex;gap:12px;align-items:flex-start;margin:12px 0 0;padding:12px 16px;border:1px solid #62402b;border-radius:10px;background:#25180f}
        .fk-guides-emergency>svg{color:#ff873e;flex-shrink:0}
        .fk-guides-footer{text-align:center;padding:14px 0 0;margin:0}
        .fk-guides-contact{display:inline-block;background:#ff873e;color:#160c06;padding:9px 18px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:700}
        .fk-guides-footer p,.fk-guides-footer small{font-size:12px;color:#b9a99b;margin:8px 0}
        .fk-guides-footer nav{display:flex;justify-content:center;flex-wrap:wrap;gap:8px 16px;margin:9px 0}
        .fk-guides-footer nav a{color:#ff873e;font-size:12px;text-decoration:none}
        .fk-guides a:hover{text-decoration:underline}
        .fk-guides a:focus-visible{outline:2px solid #ff873e;outline-offset:4px}
        @media(max-width:900px){.fk-guides{padding:10px 16px}.fk-guides-back{position:static;margin-bottom:12px}.fk-guides-title{max-width:100%}.fk-guides-grid{grid-template-columns:1fr;padding:4px 14px}.fk-guides-grid article:nth-last-child(2){border-bottom:1px solid #493427}.fk-guides-grid p,.fk-guides-emergency p{font-size:15px}}
      `}</style>
    </main>
  );
}
