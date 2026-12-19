// src/components/footer/Footer.jsx
import { Link } from "react-router";
import useBranding from "../../hooks/useBranding";
import {
  FaFacebookF,
  FaWhatsapp,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaEnvelope,
} from "react-icons/fa";

const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61597418947513";
const WHATSAPP_URL = "https://wa.me/8801887640827";
const PHONE_NUMBER = "+880 1887-640827";
const PHONE_HREF = "tel:+8801887640827";
const EMAIL = "info@aadiswad.com";
const ADDRESS =
  "দোকান নং ১, দস্ত মোহাম্মদ বিল্ডিং, ৫৩/এ কাজেম আলী বাই লেন, খলিফাপট্টি, চট্টগ্রাম";

const NAV_LINKS = [
  { to: "/", label: "হোম" },
  { to: "/all-products", label: "পণ্যসমূহ" },
  { to: "/about", label: "আমাদের সম্পর্কে" },
  { to: "/contact", label: "যোগাযোগ" },
];

const Footer = () => {
  const { branding, assets } = useBranding();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-brand-border bg-brand-cream text-brand-ink">
      {/* Top CTA band */}
      <div className="border-b border-brand-border bg-brand-secondary/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:py-10 sm:text-left">
          <div>
            <h2 className="noto-serif-bengali-normal text-2xl text-brand-forest">
              আমাদের ফেসবুক পরিবারে যোগ দিন
            </h2>
            <p className="hind-siliguri-regular mt-1 text-sm text-brand-neutral-600">
              নতুন অফার ও আপডেট জানতে আমাদের ফলো করুন।
            </p>
          </div>

          <a
            href={FACEBOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl bg-brand-forest px-5 py-3 text-sm text-white shadow-sm transition-colors hover:bg-brand-forest/90 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            aria-label="ফেসবুক পেজ ফলো করুন (নতুন ট্যাবে খুলবে)"
            title="ফেসবুক পেজ ফলো করুন"
          >
            <FaFacebookF aria-hidden="true" />
            ফেসবুক পেজ ফলো করুন
          </a>
        </div>
      </div>

      {/* Main footer */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-3 lg:gap-10">
          {/* Brand / About */}
          <div>
            <Link
              to="/"
              className="inline-flex rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
              aria-label={`${branding.brandNameBn} — হোম`}
            >
              <img
                src={assets.horizontal}
                alt={branding.brandNameBn}
                width={1016}
                height={460}
                className="h-16 w-auto"
              />
            </Link>
            <p className="hind-siliguri-regular mt-3 max-w-sm text-sm leading-7 text-brand-neutral-600">
              {branding.footerDescription}
            </p>

            {/* Social */}
            <nav aria-label="সোশ্যাল মিডিয়া" className="mt-4">
              <ul className="flex items-center gap-3">
                <li>
                  <IconLink
                    href={FACEBOOK_URL}
                    label="ফেসবুক পেজ (নতুন ট্যাবে খুলবে)"
                  >
                    <FaFacebookF aria-hidden="true" />
                  </IconLink>
                </li>
                <li>
                  <IconLink
                    href={WHATSAPP_URL}
                    label="হোয়াটসঅ্যাপে যোগাযোগ করুন (নতুন ট্যাবে খুলবে)"
                  >
                    <FaWhatsapp aria-hidden="true" />
                  </IconLink>
                </li>
              </ul>
            </nav>
          </div>

          {/* Navigation */}
          <nav aria-labelledby="footer-nav-heading">
            <h3
              id="footer-nav-heading"
              className="noto-serif-bengali-normal text-lg text-brand-forest"
            >
              নেভিগেশন
            </h3>
            <ul className="mt-3 space-y-2.5">
              {NAV_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="hind-siliguri-regular inline-block rounded-md text-sm text-brand-ink/85 transition-colors hover:text-brand-forest hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact Info */}
          <div>
            <h3 className="noto-serif-bengali-normal text-lg text-brand-forest">
              যোগাযোগ
            </h3>
            <address className="mt-3 space-y-3 text-sm not-italic">
              <p className="hind-siliguri-regular flex items-start gap-2.5 leading-7 text-brand-neutral-600">
                <FaMapMarkerAlt
                  className="mt-1.5 shrink-0 text-brand-forest"
                  aria-hidden="true"
                />
                <span>{ADDRESS}</span>
              </p>
              <p className="hind-siliguri-regular flex items-center gap-2.5">
                <FaPhoneAlt
                  className="shrink-0 text-brand-forest"
                  aria-hidden="true"
                />
                <a
                  href={PHONE_HREF}
                  className="rounded-md text-brand-ink transition-colors hover:text-brand-forest hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                >
                  {PHONE_NUMBER}
                </a>
              </p>
              <p className="hind-siliguri-regular flex items-center gap-2.5">
                <FaEnvelope
                  className="shrink-0 text-brand-forest"
                  aria-hidden="true"
                />
                <a
                  href={`mailto:${EMAIL}`}
                  className="rounded-md break-all text-brand-ink transition-colors hover:text-brand-forest hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                >
                  {EMAIL}
                </a>
              </p>
            </address>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center gap-2 border-t border-brand-border pt-6 text-center">
          <p className="hind-siliguri-regular text-xs text-brand-neutral-600">
            © {year} {branding.brandNameBn} — সর্বস্বত্ব সংরক্ষিত।
          </p>
          <p className="hind-siliguri-regular text-xs text-brand-neutral-600">
            Developed by{" "}
            <a
              href="https://sabuj-chowdhury-portfolio.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="hind-siliguri-semibold inline-block rounded-md text-brand-forest underline-offset-4 transition-colors hover:text-brand-leaf hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
            >
              Sabuj Chowdhury
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

const IconLink = ({ href, label, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={label}
    title={label}
    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-brand-surface text-brand-forest transition-colors hover:border-brand-forest hover:bg-brand-forest hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
  >
    {children}
  </a>
);

export default Footer;
