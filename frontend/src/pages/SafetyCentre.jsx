import { ArrowLeft, ShieldCheck, Users, HeartHandshake, Utensils, LockKeyhole, Flag, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

const sections = [
  { icon: Users, title: 'Meet safely', text: 'Meet in public for the first time, tell someone you trust and leave if you feel unsafe.' },
  { icon: ShieldCheck, title: 'Women-only gatherings', text: 'Hosts can choose women-only gatherings where available. This does not guarantee safety.' },
  { icon: HeartHandshake, title: 'Respect boundaries', text: 'Share gathering details clearly. Respect hosts, guests, personal choices and boundaries.' },
  { icon: Utensils, title: 'Food & allergies', text: 'Check ingredients, allergies, cross-contamination, hygiene and AI Kitchen suggestions before eating.' },
  { icon: LockKeyhole, title: 'Protect your privacy', text: 'Never post passwords, ID documents, financial details or your home address publicly.' },
  { icon: Flag, title: 'Report concerns', text: 'Report unsafe behaviour, suspicious profiles or harmful content. Block users where supported.' },
];

export default function SafetyCentre() {
  return (
    <main className="fk-safe">
      <header className="fk-safe-header">
        <Link to="/" className="fk-safe-back"><ArrowLeft size={18} aria-hidden="true" /> Back to Homepage</Link>
        <div className="fk-safe-title">
          <ShieldCheck size={30} aria-hidden="true" />
          <h1>Safety <span>Centre</span></h1>
          <p>Connect safely. Share responsibly.</p>
        </div>
      </header>
      <section className="fk-safe-grid" aria-label="Safety guidance">
        {sections.map(({ icon: Icon, title, text }) => (
          <article key={title}>
            <div className="fk-safe-icon"><Icon size={21} aria-hidden="true" /></div>
            <div><h2>{title}</h2><p>{text}</p></div>
          </article>
        ))}
      </section>
      <section className="fk-safe-emergency">
        <AlertTriangle size={23} aria-hidden="true" />
        <div><h2>In an emergency</h2><p>FoodKindl is not an emergency service. Contact local emergency services if you are in immediate danger.</p></div>
      </section>
      <footer className="fk-safe-footer">
        <Link className="fk-safe-contact" to="/contact">Report a Safety Concern</Link>
        <p>Reports may lead to warnings, content removal or account restrictions.</p>
        <nav aria-label="Related policies"><Link to="/privacy">Privacy Policy</Link><Link to="/community-guidelines">Community Guidelines</Link><Link to="/terms">Terms of Use</Link></nav>
        <small>© 2026 KnightnKindle Pvt Ltd</small>
      </footer>
      <style>{`
        .fk-safe{width:100%;max-width:1200px;margin:0 auto;padding:10px 24px 16px;color:#fff5eb;box-sizing:border-box}
        .fk-safe *{box-sizing:border-box}
        .fk-safe-header{position:relative;padding:0 0 16px;margin:0;min-height:0}
        .fk-safe-back{position:absolute;top:0;left:0;display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border:1px solid #80502e;border-radius:8px;background:#25180f;color:#ff873e;text-decoration:none;font-size:13px;font-weight:600}
        .fk-safe-title{text-align:center;margin:0 auto;max-width:55%}
        .fk-safe-title>svg{color:#ff873e;display:block;margin:0 auto 3px}
        .fk-safe-title h1{font-size:clamp(26px,3vw,36px);line-height:1.2;margin:3px 0;color:#fff5eb}
        .fk-safe-title h1 span{color:#ff873e}
        .fk-safe-title p{font-size:14px;color:#d4c5b8;margin:4px 0}
        .fk-safe-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px;background:linear-gradient(135deg,#21170f,#14100c);border:1px solid #62402b;border-radius:14px;padding:4px 18px;margin:0}
        .fk-safe-grid article{display:flex;align-items:flex-start;gap:12px;padding:13px 0;border-bottom:1px solid #493427;min-width:0}
        .fk-safe-grid article:nth-last-child(-n+2){border-bottom:0}
        .fk-safe-icon{display:grid;place-items:center;width:36px;height:36px;flex-shrink:0;background:#392317;color:#ff873e;border-radius:9px}
        .fk-safe h2{font-size:15px;line-height:1.4;margin:0 0 4px;color:#fff5eb}
        .fk-safe-grid p,.fk-safe-emergency p{font-size:14px;line-height:1.5;margin:0;color:#d4c5b8;overflow-wrap:anywhere}
        .fk-safe-emergency{display:flex;gap:12px;align-items:flex-start;margin:12px 0 0;padding:12px 16px;border:1px solid #62402b;border-radius:10px;background:#25180f}
        .fk-safe-emergency>svg{color:#ff873e;flex-shrink:0}
        .fk-safe-footer{text-align:center;padding:14px 0 0;margin:0}
        .fk-safe-contact{display:inline-block;background:#ff873e;color:#160c06;padding:9px 18px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:700}
        .fk-safe-footer p,.fk-safe-footer small{font-size:12px;color:#b9a99b;margin:8px 0}
        .fk-safe-footer nav{display:flex;justify-content:center;flex-wrap:wrap;gap:8px 16px;margin:9px 0}
        .fk-safe-footer nav a{color:#ff873e;font-size:12px;text-decoration:none}
        .fk-safe a:hover{text-decoration:underline}
        .fk-safe a:focus-visible{outline:2px solid #ff873e;outline-offset:4px}
        @media(max-width:768px){.fk-safe{padding:10px 16px}.fk-safe-back{position:static;margin-bottom:12px}.fk-safe-title{max-width:100%}.fk-safe-grid{grid-template-columns:1fr;padding:4px 14px}.fk-safe-grid article:nth-last-child(2){border-bottom:1px solid #493427}.fk-safe-grid p,.fk-safe-emergency p{font-size:15px}}
      `}</style>
    </main>
  );
}
