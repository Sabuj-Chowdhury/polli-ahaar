// src/pages/contact/Contact.jsx
import { MotionConfig, motion } from "motion/react";
import {
  FaWhatsapp,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaFacebookF,
  FaEnvelope,
} from "react-icons/fa";
import { FiClock, FiExternalLink } from "react-icons/fi";
import useBranding from "../../hooks/useBranding";

const MotionDiv = motion.div;
const MotionArticle = motion.article;

const PHONE_NUMBER = "+880 1887-640827";
const PHONE_HREF = "tel:+8801887640827";
const WHATSAPP_URL = "https://wa.me/8801887640827";
const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61597418947513";
const EMAIL = "info@aadiswad.com";
const ADDRESS =
  "দোকান নং ১, দস্ত মোহাম্মদ বিল্ডিং, ৫৩/এ কাজেম আলী বাই লেন, খলিফাপট্টি, চট্টগ্রাম";
const BUSINESS_HOURS = "প্রতিদিন: সকাল ৯টা – রাত ৯টা";
const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  ADDRESS
)}`;

const isExternalLink = (link) => /^https?:/i.test(link || "");

const Contact = () => {
  const { branding } = useBranding();

  return (
    <MotionConfig reducedMotion="user">
      <section className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
        {/* Heading */}
        <MotionDiv
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mb-10 text-center"
        >
          <p className="hind-siliguri-semibold mb-2 inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-secondary/70 px-3 py-1 text-xs text-brand-forest">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-brand-gold"
            />
            সাহায্য ও সহযোগিতা
          </p>
          <h1 className="noto-serif-bengali-normal text-3xl text-brand-forest sm:text-4xl">
            যোগাযোগ করুন
          </h1>
          <span
            aria-hidden="true"
            className="mx-auto mt-3 block h-1 w-20 rounded-full bg-gradient-to-r from-brand-gold to-brand-leaf"
          />
          <p className="hind-siliguri-regular mx-auto mt-3 max-w-xl text-sm leading-7 text-brand-neutral-600 sm:text-base">
            যেকোনো প্রশ্ন, অর্ডার বা সহযোগিতার জন্য সরাসরি আমাদের সাথে যোগাযোগ
            করুন।
          </p>
        </MotionDiv>

        {/* Contact methods: 2x2 grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <ContactCard
            icon={<FaWhatsapp />}
            title="WhatsApp"
            value={PHONE_NUMBER}
            description="দ্রুত উত্তর পেতে WhatsApp-এ মেসেজ করুন।"
            link={WHATSAPP_URL}
            action="চ্যাট করুন"
          />

          <ContactCard
            icon={<FaPhoneAlt />}
            title="ফোন"
            value={PHONE_NUMBER}
            description="সকাল ৯টা থেকে রাত ৯টা পর্যন্ত কল করতে পারেন।"
            link={PHONE_HREF}
            action="এখনই কল করুন"
          />

          <ContactCard
            icon={<FaEnvelope />}
            title="ইমেইল"
            value={EMAIL}
            description="অর্ডার, পণ্য বা সহযোগিতা সংক্রান্ত যেকোনো বিষয়ে লিখুন।"
            link={`mailto:${EMAIL}`}
            action="ইমেইল করুন"
          />

          <ContactCard
            icon={<FaFacebookF />}
            title="Facebook"
            value={`${branding.brandNameBn} — চট্টগ্রাম`}
            description="নতুন পণ্য ও অফারের খবর পেতে আমাদের পেজ ফলো করুন।"
            link={FACEBOOK_URL}
            action="পেজ দেখুন"
          />
        </div>

        {/* Showroom / Address + hours */}
        <MotionDiv
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mt-5 overflow-hidden rounded-2xl border border-brand-border bg-brand-surface shadow-sm"
        >
          <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-7">
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-xl text-brand-forest"
              >
                <FaMapMarkerAlt />
              </span>
              <div>
                <h2 className="noto-serif-bengali-normal text-lg text-brand-forest">
                  আমাদের ঠিকানা
                </h2>
                <p className="hind-siliguri-regular mt-2 text-sm leading-7 text-brand-ink/85">
                  {ADDRESS}
                </p>
                <a
                  href={MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hind-siliguri-semibold mt-3 inline-flex items-center gap-1.5 rounded-lg text-sm text-brand-forest underline decoration-brand-gold decoration-2 underline-offset-4 transition-colors hover:text-brand-leaf focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                  aria-label="গুগল ম্যাপে ঠিকানা দেখুন (নতুন ট্যাবে খুলবে)"
                >
                  Google Maps-এ দেখুন
                  <FiExternalLink aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-xl text-brand-forest"
              >
                <FiClock />
              </span>
              <div>
                <h2 className="noto-serif-bengali-normal text-lg text-brand-forest">
                  ব্যবসায়িক সময়
                </h2>
                <p className="hind-siliguri-regular mt-2 text-sm leading-7 text-brand-ink/85">
                  {BUSINESS_HOURS}
                </p>
                <p className="hind-siliguri-regular mt-1 text-xs leading-6 text-brand-neutral-600">
                  সময়ের বাইরে WhatsApp-এ মেসেজ রেখে গেলে আমরা পরের কর্মদিবসে
                  উত্তর দেওয়ার চেষ্টা করি।
                </p>
              </div>
            </div>
          </div>
        </MotionDiv>
      </section>
    </MotionConfig>
  );
};

const ContactCard = ({ icon, title, value, description, link, action }) => {
  const external = isExternalLink(link);

  return (
    <MotionArticle
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex h-full flex-col rounded-2xl border border-brand-border bg-brand-surface p-6 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-xl text-brand-forest"
        >
          {icon}
        </span>
        <h2 className="noto-serif-bengali-normal text-lg text-brand-forest">
          {title}
        </h2>
      </div>

      <p className="hind-siliguri-semibold mt-4 break-words text-brand-ink">
        {value}
      </p>
      {description && (
        <p className="hind-siliguri-regular mt-1 flex-1 text-sm leading-6 text-brand-neutral-600">
          {description}
        </p>
      )}

      {link && (
        <a
          href={link}
          {...(external
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
          className="hind-siliguri-semibold mt-4 inline-flex w-fit items-center gap-2 rounded-xl bg-brand-forest px-4 py-2.5 text-sm text-white transition-colors hover:bg-brand-forest/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
          aria-label={
            external ? `${action} (নতুন ট্যাবে খুলবে)` : undefined
          }
        >
          {action}
        </a>
      )}
    </MotionArticle>
  );
};

export default Contact;
