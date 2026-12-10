import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Clock3,
  FileText,
  Menu,
  MessageCircle,
  PenLine,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { businessConfig } from "./config.js";
import { calculateEstimate, getSeason, getSeasonLabel, getSeasonMonthNames } from "./pricing.js";

const money = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;

function WhatsAppButton({ message, children, className = "" }) {
  const [notice, setNotice] = useState("");
  const number = businessConfig.whatsappNumber.replace(/\D/g, "");
  const href = number
    ? `https://wa.me/${number}?text=${encodeURIComponent(message)}`
    : undefined;

  return (
    <div className="whatsapp-action">
      {href ? (
        <a
          className={className}
          href={href}
          target="_blank"
          rel="noreferrer"
          onClick={() => setNotice("")}
        >
          {children}
        </a>
      ) : (
        <button
          className={className}
          type="button"
          onClick={() => setNotice("WhatsApp booking is not set up yet. Add the business number in src/config.js.")}
        >
          {children}
        </button>
      )}
      {notice && <span className="setup-notice" role="status">{notice}</span>}
    </div>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [
    ["Services", "#services"],
    ["Pricing", "#pricing"],
    ["How it works", "#how-it-works"],
    ["Contact", "#contact"],
  ];

  return (
    <header className="site-header">
      <div className="header-inner container">
        <a className="brand" href="#home" aria-label={`${businessConfig.businessName} home`}>
          <span className="brand-mark"><PenLine size={19} strokeWidth={2.2} /></span>
          <span>{businessConfig.businessName}</span>
        </a>
        <button
          className="mobile-menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
          {links.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>
          ))}
          <WhatsAppButton
            className="button button-small button-navy"
            message="Hello! I would like to enquire about booking an assignment. Please share the next steps."
          >
            Book now <ArrowUpRight size={15} />
          </WhatsAppButton>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero-section" id="home">
      <div className="hero-grid container">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> Thoughtful support, right on time</div>
          <h1>Your assignments,<br />written with <span>care.</span></h1>
          <p className="hero-intro">
            Reliable assignment writing services with flexible booking options to match your deadlines.
          </p>
          <div className="hero-actions">
            <a className="button button-gold" href="#pricing">View pricing <ArrowRight size={17} /></a>
            <WhatsAppButton
              className="button button-outline"
              message="Hello! I want to book an assignment. Please share the next steps."
            >
              <MessageCircle size={17} /> Book an assignment
            </WhatsAppButton>
          </div>
          <div className="hero-assurance">
            <span><Check size={15} /> Clear pricing</span>
            <span><Check size={15} /> Flexible booking</span>
            <span><Check size={15} /> Direct WhatsApp support</span>
          </div>
        </div>
        <div className="hero-art" aria-label="Illustration of assignment planning" role="img">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-sun" />
          <div className="paper-stack">
            <div className="paper-top">
              <div className="paper-brand"><span className="tiny-mark"><PenLine size={11} /></span> STUDY NOTES</div>
              <div className="paper-heading">A little more<br />clarity, a lot<br />less pressure.</div>
              <div className="paper-line long" />
              <div className="paper-line medium" />
              <div className="paper-line short" />
              <div className="paper-check"><Check size={15} /></div>
            </div>
          </div>
          <div className="floating-note note-top"><span className="note-icon"><Clock3 size={17} /></span><span><b>On your schedule</b><small>Booking that fits your deadline</small></span></div>
          <div className="floating-note note-bottom"><span className="note-icon gold-icon"><ShieldCheck size={17} /></span><span><b>Upfront estimates</b><small>No surprises in your quote</small></span></div>
          <div className="art-caption"><Sparkles size={14} /> Make room for your next big idea</div>
        </div>
      </div>
      <a href="#services" className="scroll-cue" aria-label="Scroll to services"><ArrowDown size={16} /></a>
    </section>
  );
}

function SectionHeading({ eyebrow, title, description, centered = false }) {
  return (
    <div className={`section-heading ${centered ? "centered" : ""}`}>
      <span className="section-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

function Services() {
  const services = [
    {
      number: "01",
      title: "Basic booking",
      description: "Standard assignment writing with regular delivery arrangements.",
      price: `${money(businessConfig.pricing.regularPerSheet)} / sheet`,
      icon: <BookOpen size={20} />,
      style: "service-blue",
    },
    {
      number: "02",
      title: "Urgent booking",
      description: "For time-sensitive assignments. Additional urgency charges apply.",
      price: `From ${money(businessConfig.pricing.regularUrgencyFee)} urgency fee`,
      icon: <Clock3 size={20} />,
      style: "service-gold",
    },
    {
      number: "03",
      title: "Priority booking",
      description: "Advance booking and priority scheduling, subject to availability.",
      price: "Ask us about priority",
      icon: <Sparkles size={20} />,
      style: "service-violet",
    },
  ];

  return (
    <section className="section services-section" id="services">
      <div className="container">
        <SectionHeading
          eyebrow="How we can help"
          title="A booking option for every deadline."
          description="Choose the support that fits your schedule. Every booking starts with clear requirements and a transparent estimate."
        />
        <div className="service-grid">
          {services.map((service) => (
            <article className="service-card" key={service.number}>
              <div className="service-card-top">
                <span className={`service-icon ${service.style}`}>{service.icon}</span>
                <span className="service-number">{service.number}</span>
              </div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <div className="service-price">{service.price}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const regularMonths = getSeasonMonthNames("regular").join(" · ");
  const peakMonths = getSeasonMonthNames("peak").join(" · ");
  const pricingCards = [
    {
      title: "Regular season",
      months: regularMonths,
      rate: businessConfig.pricing.regularPerSheet,
      urgency: businessConfig.pricing.regularUrgencyFee,
      priority: businessConfig.pricing.regularPriorityFee,
      featured: false,
    },
    {
      title: "Peak season",
      months: peakMonths,
      rate: businessConfig.pricing.peakPerSheet,
      urgency: businessConfig.pricing.peakUrgencyFee,
      priority: businessConfig.pricing.peakPriorityFee,
      featured: true,
    },
  ];

  return (
    <section className="section pricing-section" id="pricing">
      <div className="container">
        <SectionHeading
          eyebrow="Straightforward pricing"
          title="Know what to expect."
          description="A simple per-sheet rate, unchanged by writing on one or both sides. Any booking charges are shown separately."
          centered
        />
        <div className="pricing-grid">
          {pricingCards.map((card) => (
            <article className={`pricing-card ${card.featured ? "pricing-featured" : ""}`} key={card.title}>
              <div className="pricing-card-heading">
                <div>
                  <span className="pricing-kicker">{card.featured ? "BUSIER MONTHS" : "STANDARD MONTHS"}</span>
                  <h3>{card.title}</h3>
                </div>
                {card.featured && <span className="season-tag"><Sparkles size={13} /> Peak rates</span>}
              </div>
              <p className="months-label">{card.months}</p>
              <div className="rate-line">
                <strong>{money(card.rate)}</strong><span>per sheet</span>
              </div>
              <div className="price-divider" />
              <div className="package-row"><span><span className="package-bullet" /> Basic</span><b>{money(card.rate)} / sheet</b></div>
              <div className="package-row"><span><span className="package-bullet" /> Urgent</span><b>{money(card.rate)} / sheet + {money(card.urgency)}</b></div>
              <div className="package-row priority-row">
                <span><span className="package-bullet" /> Priority</span>
                <b>
                  {money(card.rate)} / sheet + {money(card.urgency)} +{" "}
                  {card.priority == null ? "applicable priority fee" : money(card.priority)}
                </b>
              </div>
              <p className="pricing-footnote">
                {card.priority == null
                  ? "Priority pricing is confirmed based on advance booking, demand and availability."
                  : "Priority booking is subject to advance booking, demand and availability."}
              </p>
            </article>
          ))}
        </div>
        <p className="pricing-note"><ShieldCheck size={16} /> Peak rates apply during these months: {getSeasonMonthNames("peak").join(", ")}. Final booking is confirmed after we review your requirements.</p>
      </div>
    </section>
  );
}

function Calculator() {
  const currentSeason = getSeason();
  const [sheets, setSheets] = useState(5);
  const [sides, setSides] = useState("one");
  const [category, setCategory] = useState("basic");
  const [season, setSeason] = useState(currentSeason);
  const estimate = useMemo(
    () => calculateEstimate({ sheets: Number(sheets), sides, category, season }),
    [sheets, sides, category, season],
  );
  const message = [
    "Hello! I want to book an assignment.",
    `Number of sheets: ${sheets}`,
    `Writing sides: ${sides === "both" ? "Both sides" : "One side"}`,
    `Total written pages: ${estimate.writtenPages}`,
    `Billable sheets: ${estimate.billableSheets}`,
    `Season: ${season === "peak" ? "Peak" : "Regular"}`,
    `Package: ${category[0].toUpperCase()}${category.slice(1)}`,
    estimate.total == null
      ? "Estimated price: Contact us for priority pricing."
      : `Estimated price: ${money(estimate.total)}`,
    "",
    "Please share the next steps for confirming my booking.",
  ].join("\n");

  const updateSheets = (event) => {
    const value = event.target.value;
    if (value === "") {
      setSheets("");
      return;
    }
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 500) setSheets(parsed);
  };

  return (
    <section className="section calculator-section" id="calculator">
      <div className="container calculator-layout">
        <div className="calculator-intro">
          <span className="section-eyebrow">Quick cost estimate</span>
          <h2>Plan your pages.<br /><span>See your estimate.</span></h2>
          <p>Adjust the details to see an instant estimate. Your final quote is confirmed once we review your assignment requirements.</p>
          <div className="current-season">
            <span className={`season-dot ${currentSeason}`} />
            <span>Current season: <b>{getSeasonLabel(currentSeason)}</b></span>
            <span className="current-month">{new Date().toLocaleString("en-IN", { month: "long" })}</span>
          </div>
          <div className="calculator-reassurance"><Check size={16} /> No commitment — just a helpful estimate</div>
        </div>
        <div className="calculator-panel">
          <div className="calc-panel-title">
            <div><span className="calc-icon"><FileText size={17} /></span><h3>Assignment estimator</h3></div>
            <span className="live-tag"><i /> Live estimate</span>
          </div>
          <div className="calc-fields">
            <label className="field-label" htmlFor="sheet-count">Number of sheets</label>
            <div className="number-input-wrap">
              <input
                id="sheet-count"
                type="number"
                min="1"
                max="500"
                step="1"
                value={sheets}
                onChange={updateSheets}
                onBlur={() => { if (!sheets || sheets < 1) setSheets(1); }}
                aria-describedby="sheet-help"
              />
              <span>sheets</span>
            </div>
            <span className="field-help" id="sheet-help">Enter a number from 1 to 500</span>

            <fieldset className="calc-fieldset">
              <legend className="field-label">Writing sides</legend>
              <div className="segmented-control">
                <button type="button" className={sides === "one" ? "selected" : ""} onClick={() => setSides("one")}>One side</button>
                <button type="button" className={sides === "both" ? "selected" : ""} onClick={() => setSides("both")}>Both sides</button>
              </div>
            </fieldset>

            <div className="select-grid">
              <label className="select-field">
                <span className="field-label">Booking category</span>
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="basic">Basic</option>
                  <option value="urgent">Urgent</option>
                  <option value="priority">Priority</option>
                </select>
              </label>
              <label className="select-field">
                <span className="field-label">Season</span>
                <select value={season} onChange={(event) => setSeason(event.target.value)}>
                  <option value="regular">Regular season</option>
                  <option value="peak">Peak season</option>
                </select>
              </label>
            </div>
          </div>
          <div className="estimate-breakdown" aria-live="polite">
            <div className="breakdown-row"><span>Billable sheets</span><b>{estimate.billableSheets} sheets</b></div>
            <div className="breakdown-row"><span>Written pages</span><b>{estimate.writtenPages} pages</b></div>
            <div className="breakdown-row"><span>Per-sheet rate</span><b>{money(estimate.ratePerSheet)} / sheet</b></div>
            <div className="breakdown-row"><span>Sheet charges</span><b>{money(estimate.baseCharge)}</b></div>
            {category !== "basic" && (
              <div className="breakdown-row"><span>Urgency charge</span><b>{money(estimate.urgencyCharge)}</b></div>
            )}
            {category === "priority" && estimate.priorityCharge != null && (
              <div className="breakdown-row"><span>Priority fee</span><b>{money(estimate.priorityCharge)}</b></div>
            )}
            <div className="estimate-total">
              <span>Estimated total</span>
              <strong>{estimate.total == null ? "Contact us" : money(estimate.total)}</strong>
            </div>
            {estimate.total == null && <p className="priority-contact-note">Contact us for priority pricing. The fee depends on advance booking and availability.</p>}
          </div>
          <WhatsAppButton className="button button-whatsapp calc-book-button" message={message}>
            <MessageCircle size={18} /> Enquire on WhatsApp <ArrowRight size={17} />
          </WhatsAppButton>
          <p className="estimate-disclaimer">Estimate only. Final pricing is confirmed after requirement review.</p>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    ["01", "Choose your requirements", "Tell us about your sheets, writing sides and deadline."],
    ["02", "Get a cost estimate", "Use the calculator for a clear, itemised estimate."],
    ["03", "Message us on WhatsApp", "Share your requirements and ask any questions."],
    ["04", "Confirm your booking", "Agree on availability, price and delivery details."],
  ];

  return (
    <section className="section steps-section" id="how-it-works">
      <div className="container">
        <SectionHeading eyebrow="A simple process" title="From first question to confirmed booking." centered />
        <div className="steps-grid">
          {steps.map(([number, title, description], index) => (
            <article className="step-card" key={number}>
              <div className="step-top"><span className="step-number">{number}</span>{index < steps.length - 1 && <span className="step-connector" />}</div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ImportantInfo() {
  const points = [
    "Base charges are calculated per sheet, whether you write on one side or both.",
    "Writing on both sides of one sheet counts as two written pages; the sheet price stays the same.",
    "Urgency charges are additional to per-sheet charges.",
    "Priority booking requires advance booking and is subject to availability.",
    "Priority charges may change depending on pre-booking demand.",
    `Peak season pricing applies during these months: ${getSeasonMonthNames("peak").join(", ")}.`,
  ];

  return (
    <section className="important-section">
      <div className="container important-layout">
        <div className="important-title">
          <span className="section-eyebrow">Before you book</span>
          <h2>A few things<br />to keep in mind.</h2>
          <p>We believe the details should be clear from the start.</p>
        </div>
        <ul className="important-list">
          {points.map((point) => <li key={point}><span><Check size={14} /></span>{point}</li>)}
        </ul>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className="section contact-section" id="contact">
      <div className="container contact-card">
        <div className="contact-copy">
          <span className="section-eyebrow">Let’s get started</span>
          <h2>Have an assignment<br />in mind?</h2>
          <p>Share what you need, and we’ll help you figure out the right next step.</p>
          <WhatsAppButton
            className="button button-gold"
            message="Hello! I have an assignment enquiry. Please share the next steps."
          >
            <MessageCircle size={17} /> Chat with us on WhatsApp <ArrowUpRight size={17} />
          </WhatsAppButton>
        </div>
        <div className="contact-details">
          <div className="contact-detail"><span className="detail-icon"><MessageCircle size={17} /></span><div><small>WhatsApp</small><b>{businessConfig.whatsappNumber ? `+${businessConfig.whatsappNumber}` : "Add your WhatsApp number"}</b></div></div>
          <div className="contact-detail"><span className="detail-icon"><PenLine size={17} /></span><div><small>Email</small><b>{businessConfig.contactEmail}</b></div></div>
          <div className="contact-detail"><span className="detail-icon"><Clock3 size={17} /></span><div><small>Business hours</small><b>{businessConfig.businessHours}</b></div></div>
          <div className="contact-detail"><span className="detail-icon"><ShieldCheck size={17} /></span><div><small>Location</small><b>{businessConfig.contactAddress}</b></div></div>
          <div className="contact-note">Business details can be updated in <code>src/config.js</code>.</div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand-block">
            <a className="brand footer-brand" href="#home"><span className="brand-mark"><PenLine size={18} /></span>{businessConfig.businessName}</a>
            <p>Reliable assignment writing, with care in every detail.</p>
          </div>
          <div className="footer-links">
            <span className="footer-label">Explore</span>
            <a href="#services">Services</a><a href="#pricing">Pricing</a><a href="#how-it-works">How it works</a><a href="#contact">Contact</a>
          </div>
          <div className="footer-links footer-pricing">
            <span className="footer-label">Pricing at a glance</span>
            <span>Regular: {money(businessConfig.pricing.regularPerSheet)} / sheet</span>
            <span>Peak: {money(businessConfig.pricing.peakPerSheet)} / sheet</span>
            <a href="#calculator">Calculate your estimate <ArrowRight size={14} /></a>
          </div>
          <div className="footer-links">
            <span className="footer-label">Get in touch</span>
            <span>{businessConfig.whatsappNumber || "WhatsApp number not configured"}</span>
            <WhatsAppButton className="footer-chat" message="Hello! I would like to enquire about an assignment.">
              Message us <ArrowUpRight size={14} />
            </WhatsAppButton>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {businessConfig.businessName}. All rights reserved.</span>
          <a href="#home">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Services />
        <Pricing />
        <Calculator />
        <HowItWorks />
        <ImportantInfo />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
