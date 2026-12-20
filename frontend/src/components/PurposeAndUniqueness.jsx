import {
  Heart,
  Users,
  Utensils,
  ShieldCheck,
  Store,
  HeartHandshake,
} from "lucide-react";

import "../styles/PurposeAndUniqueness.css";

const purposeItems = [
  {
    icon: Heart,
    title: "Reduce loneliness",
  },
  {
    icon: Users,
    title: "Connect generations",
  },
  {
    icon: Utensils,
    title: "Create belonging",
  },
];

const uniqueItems = [
  {
    icon: HeartHandshake,
    title: "Purposeful community",
    description:
      "A food-first space for real, meaningful connections beyond the screen.",
  },
  {
    icon: Users,
    title: "For every generation",
    description:
      "Welcoming people of all ages, especially older adults, to connect, learn and share.",
  },
  {
    icon: ShieldCheck,
    title: "Intelligent content filtering",
    description:
      "AI-assisted post filtering helps keep the community relevant, respectful and food-focused.",
  },
  {
    icon: Store,
    title: "Support for local businesses",
    description:
      "More visibility and opportunities for independent cafés, restaurants and food creators.",
  },
];

export default function PurposeAndUniqueness() {
  return (
    <section
      className="fk-purpose-unique-section"
      id="our-purpose"
      aria-labelledby="fk-purpose-title"
    >
      <div className="fk-pu-background" aria-hidden="true" />

      <div className="fk-pu-container">

        {/* OUR PURPOSE */}
        <div className="fk-pu-purpose">
          <span className="fk-pu-kicker">
            OUR PURPOSE
          </span>

          <h2 id="fk-purpose-title">
            To <span>reduce loneliness</span> and bring
            people closer through food.
          </h2>

          <p className="fk-pu-description">
            FoodKindl aims to reduce loneliness and
            social isolation, especially among older
            adults, by creating opportunities for
            people of all ages to connect, share meals,
            learn from one another and find a sense
            of belonging.
          </p>

          <div className="fk-pu-purpose-grid">
            {purposeItems.map(({ icon: Icon, title }) => (
              <div className="fk-pu-purpose-item" key={title}>
                <Icon size={34} strokeWidth={1.7} aria-hidden="true" />
                <h3>{title}</h3>
              </div>
            ))}
          </div>
        </div>

        {/* WHY FOODKINDL IS UNIQUE */}
        <div
          className="fk-pu-unique"
          id="why-foodkindl"
        >
          <span className="fk-pu-kicker">
            WHY FOODKINDL IS UNIQUE
          </span>

          <h2>
            More than a <span>social platform.</span>
          </h2>

          <div className="fk-pu-unique-list">
            {uniqueItems.map(
              ({ icon: Icon, title, description }) => (
                <article
                  className="fk-pu-unique-item"
                  key={title}
                >
                  <div className="fk-pu-icon">
                    <Icon
                      size={27}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="fk-pu-item-copy">
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </article>
              )
            )}
          </div>
        </div>

      </div>
    </section>
  );
}