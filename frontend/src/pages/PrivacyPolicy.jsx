import {
  ArrowLeft,
  ShieldCheck,
  Database,
  Fingerprint,
  LockKeyhole,
  UserRound,
  Mail,
} from "lucide-react";

import { Link } from "react-router-dom";

const sections = [
  {
    icon: Database,
    title: "What we collect",
    text: "We may collect account and profile details, location, posts, messages, gathering details, device information, cookies and identity information where verification is required.",
  },
  {
    icon: Fingerprint,
    title: "How we use it",
    text: "We use information to provide food experiences, recommendations, messaging, AI features, content moderation, customer support, platform improvements and legal compliance.",
  },
  {
    icon: LockKeyhole,
    title: "Sharing & security",
    text: "Public content may be visible to others. Data may be shared with service providers, including maps, AI and hosting providers, or when legally required. Processing may occur outside your country. We use reasonable safeguards, but no service is completely secure.",
  },
  {
    icon: ShieldCheck,
    title: "Safety & retention",
    text: "Identity documents are not intended for public display. Data is retained as necessary for services, safety and legal obligations. Children must meet applicable age and parental consent requirements.",
  },
  {
    icon: UserRound,
    title: "Your rights",
    text: "Subject to applicable law, you may access, correct or request deletion of your data, withdraw consent, delete your account or raise a privacy grievance.",
  },
  {
    icon: Mail,
    title: "Questions & updates",
    text: "We may update this policy and notify users of significant changes. Contact us for privacy questions, grievances or account deletion.",
  },
];

export default function PrivacyPolicy() {
  return (
    <main className="fk-privacy">

      {/* BACK BUTTON */}

      <Link to="/" className="fkp-back">
  <ArrowLeft size={18} strokeWidth={2} />
  <span>Back to Homepage</span>
</Link>

      {/* COMPACT HEADER */}

      <header className="fkp-hero">
        <ShieldCheck size={34} aria-hidden="true" />

        <h1>
          Privacy <span>Policy</span>
        </h1>

        <p>Your privacy matters. Your trust matters.</p>

        <small>Effective: 19 August 2026</small>
      </header>

      {/* PRIVACY POLICY SECTIONS */}

      <section
        className="fkp-panel"
        aria-label="Privacy policy details"
      >
        {sections.map(({ icon: Icon, title, text }) => (
          <article className="fkp-item" key={title}>

            <div className="fkp-icon">
              <Icon size={21} aria-hidden="true" />
            </div>

            <div className="fkp-copy">
              <h2>{title}</h2>
              <p>{text}</p>
            </div>

          </article>
        ))}
      </section>

      {/* CONTACT AND COPYRIGHT */}

      <div className="fkp-contact">

        <Link to="/contact">
          <Mail size={16} />
          Contact FoodKindl
        </Link>

        <p>
          KnightnKindle Pvt Ltd · Operator of FoodKindl
        </p>

        <small>© 2026 All rights reserved.</small>

      </div>

      {/* INLINE CSS */}

      <style>{`

        .fk-privacy {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 12px 24px;
          box-sizing: border-box;
          color: #fff5eb;
        }

        .fk-privacy * {
          box-sizing: border-box;
        }

        /* BACK BUTTON */

        .fkp-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 16px;
  margin: 0;

  color: #ff873e;
  background: rgba(255, 135, 62, 0.06);
  border: 1px solid rgba(255, 135, 62, 0.35);
  border-radius: 8px;

  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.fkp-back:hover {
  background: rgba(255, 135, 62, 0.15);
  border-color: #ff873e;
  color: #ffb17d;
}

.fkp-back svg {
  flex-shrink: 0;
}

        /* COMPACT HEADER */

        .fkp-hero {
          text-align: center;
          padding: 4px 0 18px;
          margin: 0;
          min-height: 0;
        }

        .fkp-hero > svg {
          display: block;
          margin: 0 auto 5px;
          color: #ff873e;
        }

        .fkp-hero h1 {
          font-size: clamp(28px, 3vw, 38px);
          line-height: 1.2;
          margin: 5px 0;
          font-weight: 700;
          color: #fff5eb;
        }

        .fkp-hero h1 span {
          color: #ff873e;
        }

        .fkp-hero p {
          color: #d4c5b8;
          margin: 5px 0;
          font-size: 15px;
          line-height: 1.5;
        }

        .fkp-hero small {
          color: #b9a99b;
          font-size: 12px;
        }

        /* TWO-COLUMN PRIVACY PANEL */

        .fkp-panel {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0 28px;

          background: linear-gradient(
            135deg,
            #21170f,
            #14100c
          );

          border: 1px solid rgba(255,135,62,.25);
          border-radius: 16px;
          padding: 6px 22px;
          margin: 0;
        }

        .fkp-item {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          padding: 16px 0;
          min-width: 0;

          border-bottom:
            1px solid rgba(255,135,62,.12);
        }

        .fkp-item:nth-last-child(-n+2) {
          border-bottom: none;
        }

        .fkp-icon {
          display: grid;
          place-items: center;

          width: 38px;
          height: 38px;
          flex-shrink: 0;

          color: #ff873e;
          background: rgba(255,135,62,.09);
          border-radius: 10px;
        }

        .fkp-copy {
          flex: 1;
          min-width: 0;
        }

        .fkp-item h2 {
          font-size: 16px;
          font-weight: 650;
          line-height: 1.4;
          margin: 0 0 5px;
          color: #fff5eb;
        }

        .fkp-item p {
          margin: 0;
          color: #d4c5b8;
          font-size: 14px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        /* COMPACT CONTACT SECTION */

        .fkp-contact {
          text-align: center;
          padding: 16px 0 4px;
          margin: 0;
        }

        .fkp-contact a {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;

          background: #ff873e;
          color: #160c06;

          padding: 10px 22px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;

          transition: background .2s ease;
        }

        .fkp-contact a:hover {
          background: #ffa15f;
        }

        .fkp-contact p {
          color: #b9a99b;
          font-size: 12px;
          margin: 10px 0 3px;
          line-height: 1.5;
        }

        .fkp-contact small {
          color: #b9a99b;
          font-size: 12px;
        }

        /* ACCESSIBILITY */

        .fk-privacy a:focus-visible {
          outline: 2px solid #ff873e;
          outline-offset: 4px;
        }

        /* MOBILE RESPONSIVE */

        @media (max-width: 768px) {

          .fk-privacy {
            padding: 12px 16px;
          }

          .fkp-hero {
            padding: 14px 0 18px;
          }

          .fkp-panel {
            grid-template-columns: 1fr;
            padding: 4px 16px;
          }

          .fkp-item {
            padding: 15px 0;
            gap: 12px;
          }

          .fkp-item:nth-last-child(2) {
            border-bottom:
              1px solid rgba(255,135,62,.12);
          }

          .fkp-item p {
            font-size: 15px;
          }

          .fkp-icon {
            width: 36px;
            height: 36px;
          }

        }

        @media (prefers-reduced-motion: reduce) {
          .fkp-contact a {
            transition: none;
          }
        }

      `}</style>

    </main>
  );
}