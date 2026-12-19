// src/pages/aboutUs/AboutUs.jsx
import { MotionConfig, motion } from "motion/react";
import { Link } from "react-router";
import {
  FiArrowRight,
  FiCheckCircle,
  FiMapPin,
  FiPhoneCall,
  FiShield,
} from "react-icons/fi";
import useBranding from "../../hooks/useBranding";
import { ORIGIN_OPTIONS } from "../../utils/productOptions";
import { formatNumber } from "../../utils/format";

const MotionDiv = motion.div;
const MotionLi = motion.li;
const MotionUl = motion.ul;

const VALUES = [
  {
    icon: <FiShield />,
    title: "গুণগত মান যাচাই",
    desc: "প্রতিটি ধাপে যাচাই—যাতে আপনি পান আসল ও বিশুদ্ধ পণ্য।",
  },
  {
    icon: <FiMapPin />,
    title: "সরাসরি উৎস থেকে",
    desc: "গ্রামের কৃষক ও বিশ্বস্ত উৎপাদকদের কাছ থেকে সরাসরি সংগ্রহ।",
  },
  {
    icon: <FiCheckCircle />,
    title: "ন্যায্য ও স্বচ্ছ দাম",
    desc: "খাঁটি, স্বাস্থ্যসম্মত পণ্য সাশ্রয়ী দামে আপনার ঘরে।",
  },
];

const QUALITY_STEPS = [
  {
    title: "সরাসরি সংগ্রহ",
    desc: "কৃষক ও বিশ্বস্ত উৎপাদকদের কাছ থেকে মৌসুমি খাঁটি পণ্য সংগ্রহ করা হয়।",
  },
  {
    title: "গুণগত মান যাচাই",
    desc: "ঘ্রাণ, স্বাদ, আর্দ্রতা ও ভেজালের বিষয়গুলো যত্নসহকারে যাচাই করা হয়।",
  },
  {
    title: "নিরাপদ প্যাকেজিং",
    desc: "পরিষ্কার ও স্বাস্থ্যকর পরিবেশে প্যাক করে নিরাপদে সিল করা হয়।",
  },
  {
    title: "যত্নের ডেলিভারি",
    desc: "সারা দেশে দ্রুত ও যত্নের সাথে পণ্য পৌঁছে দেওয়া হয় আপনার দোরগোড়ায়।",
  },
];

const reveal = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.45, ease: "easeOut" },
};

const AboutUs = () => {
  const { branding, assets } = useBranding();

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-brand-cream text-brand-ink">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-brand-border bg-gradient-to-b from-brand-secondary/70 via-brand-cream to-brand-cream">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand-gold/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 bottom-0 h-56 w-56 rounded-full bg-brand-leaf/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-12 sm:py-16">
            <MotionDiv
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="mx-auto max-w-3xl text-center"
            >
              <p className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-surface px-3.5 py-1.5 text-xs text-brand-forest shadow-sm">
                <img
                  src={assets.mark}
                  alt=""
                  width={512}
                  height={512}
                  className="h-5 w-5 object-contain"
                />
                আমাদের সম্পর্কে
              </p>

              <h1 className="noto-serif-bengali-normal mt-4 text-3xl leading-tight text-brand-forest sm:text-4xl md:text-5xl">
                গ্রামের খাঁটি স্বাদ,{" "}
                <span className="relative inline-block">
                  আপনার ঘরের
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-brand-gold/45"
                  />
                </span>{" "}
                বিশ্বস্ততা
              </h1>

              <p className="hind-siliguri-regular mx-auto mt-4 max-w-2xl text-sm leading-7 text-brand-neutral-600 sm:text-base">
                <span className="hind-siliguri-semibold text-brand-ink">
                  {branding.brandNameBn}
                </span>{" "}
                একটি প্রতিশ্রুতি নিয়ে যাত্রা শুরু করেছে—গ্রামের খাঁটি স্বাদ ও
                নিরাপদ খাদ্য পৌঁছে দেওয়া আপনার ঘরে।
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/all-products"
                  className="hind-siliguri-semibold group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-brand-forest px-5 py-2.5 text-sm text-white shadow-sm transition-colors hover:bg-brand-forest/90 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                >
                  <span className="relative z-10">পণ্য দেখুন</span>
                  <FiArrowRight
                    aria-hidden="true"
                    className="relative z-10 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                  />
                </Link>
                <Link
                  to="/contact"
                  className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-surface px-5 py-2.5 text-sm text-brand-forest transition-colors hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2"
                >
                  <FiPhoneCall aria-hidden="true" />
                  যোগাযোগ করুন
                </Link>
              </div>
            </MotionDiv>
          </div>
        </section>

        {/* Story */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <MotionDiv {...reveal} className="lg:col-span-7">
              <p className="hind-siliguri-semibold text-xs uppercase text-brand-gold">
                আমাদের গল্প
              </p>
              <h2 className="noto-serif-bengali-normal mt-2 text-2xl text-brand-forest sm:text-3xl">
                শেকড় থেকে আসা আসল স্বাদের প্রতিশ্রুতি
              </h2>

              <div className="hind-siliguri-regular mt-5 space-y-4 text-[15px] leading-8 text-brand-ink/85 sm:text-base">
                <p>
                  <span className="hind-siliguri-semibold text-brand-ink">
                    {branding.brandNameBn}
                  </span>{" "}
                  শুরু হয়েছে একটি প্রতিশ্রুতি নিয়ে—গ্রামের খাঁটি স্বাদ ও
                  নিরাপদ খাদ্য পৌঁছে দেওয়া আপনার ঘরে। আমরা বিশ্বাস করি, খাদ্যের
                  গুণমান শুধু স্বাদের নয়, স্বাস্থ্যের সাথেও গভীরভাবে যুক্ত।
                </p>
                <p>
                  আমাদের সংগ্রহে রয়েছে মধু, দেশি চাল, ঘি, মশলা এবং আরও অনেক
                  গ্রামীণ খাদ্যপণ্য, যা আমরা সরাসরি কৃষক ও বিশ্বস্ত উৎপাদকদের
                  কাছ থেকে সংগ্রহ করি। প্রতিটি ধাপেই রয়েছে{" "}
                  <span className="hind-siliguri-semibold text-brand-ink">
                    গুণগত মান যাচাই
                  </span>
                  —যাতে আপনি পান আসল ও বিশুদ্ধ পণ্য।
                </p>
                <p>
                  খাঁটি, স্বাস্থ্যসম্মত এবং ন্যায্য দামের পণ্য দিয়ে আপনার
                  পরিবারকে সুস্থ রাখা—এটাই আমাদের অঙ্গীকার।
                </p>
              </div>
            </MotionDiv>

            <MotionDiv {...reveal} className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-3xl border border-brand-border bg-brand-secondary/60 p-6 text-center shadow-sm sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-gold/20 blur-2xl"
                />
                <img
                  src={assets.stacked}
                  alt={`${branding.brandNameBn} লোগো`}
                  width={720}
                  height={602}
                  loading="lazy"
                  decoding="async"
                  className="relative mx-auto h-40 w-auto sm:h-48"
                />
                <p className="noto-serif-bengali-normal relative mt-3 text-lg text-brand-forest">
                  {branding.brandNameBn} — গ্রামীণ স্বাদের আসল ঠিকানা
                </p>
                <p className="hind-siliguri-regular relative mt-1 text-sm text-brand-neutral-600">
                  খাঁটি, স্বাস্থ্যসম্মত ও ন্যায্য দামের পণ্যের অঙ্গীকার।
                </p>
              </div>
            </MotionDiv>
          </div>

          {/* Values */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
            {VALUES.map((value) => (
              <MotionDiv
                key={value.title}
                {...reveal}
                className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-xl text-brand-forest"
                >
                  {value.icon}
                </span>
                <h3 className="hind-siliguri-semibold mt-3 text-lg text-brand-ink">
                  {value.title}
                </h3>
                <p className="hind-siliguri-regular mt-1.5 text-sm leading-7 text-brand-neutral-600">
                  {value.desc}
                </p>
              </MotionDiv>
            ))}
          </div>
        </section>

        {/* Sourcing districts */}
        <section className="border-y border-brand-border bg-brand-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:py-14">
            <MotionDiv {...reveal} className="mx-auto max-w-2xl text-center">
              <span
                aria-hidden="true"
                className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-xl text-brand-forest"
              >
                <FiMapPin />
              </span>
              <h2 className="noto-serif-bengali-normal text-2xl text-brand-forest sm:text-3xl">
                যেসব অঞ্চল থেকে আমাদের সংগ্রহ
              </h2>
              <p className="hind-siliguri-regular mt-3 text-sm leading-7 text-brand-neutral-600 sm:text-base">
                দেশের বিভিন্ন জেলা ও চট্টগ্রামের স্থানীয় বাজার থেকে আমরা
                সরাসরি খাঁটি পণ্য সংগ্রহ করি।
              </p>
            </MotionDiv>

            <MotionUl
              {...reveal}
              aria-label="সংগ্রহের অঞ্চলসমূহ"
              className="mx-auto mt-7 flex max-w-3xl flex-wrap items-center justify-center gap-2.5"
            >
              {ORIGIN_OPTIONS.map((district) => (
                <li
                  key={district}
                  className="hind-siliguri-medium inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-cream px-4 py-2 text-sm text-brand-ink shadow-sm"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-brand-gold"
                  />
                  {district}
                </li>
              ))}
            </MotionUl>
          </div>
        </section>

        {/* Quality steps */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <MotionDiv {...reveal} className="mx-auto max-w-2xl text-center">
            <p className="hind-siliguri-semibold text-xs uppercase text-brand-gold">
              আমাদের প্রক্রিয়া
            </p>
            <h2 className="noto-serif-bengali-normal mt-2 text-2xl text-brand-forest sm:text-3xl">
              মান যাচাই থেকে আপনার ঘরে পৌঁছানো পর্যন্ত
            </h2>
            <p className="hind-siliguri-regular mt-3 text-sm leading-7 text-brand-neutral-600 sm:text-base">
              প্রতিটি ধাপে যত্ন ও স্বচ্ছতা—কারণ আপনার পরিবারের বিশ্বাসই আমাদের
              সবচেয়ে বড় সম্পদ।
            </p>
          </MotionDiv>

          <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {QUALITY_STEPS.map((step, index) => (
              <MotionLi
                key={step.title}
                {...reveal}
                className="relative rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="hind-siliguri-semibold inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-forest text-sm text-brand-gold-light">
                    {formatNumber(index + 1).padStart(2, "০")}
                  </span>
                  <h3 className="hind-siliguri-semibold text-base text-brand-ink">
                    {step.title}
                  </h3>
                </div>
                <p className="hind-siliguri-regular mt-3 text-sm leading-7 text-brand-neutral-600">
                  {step.desc}
                </p>
              </MotionLi>
            ))}
          </ol>
        </section>

        {/* CTA */}
        <section className="px-4 pb-14 pt-2 sm:pb-20">
          <MotionDiv
            {...reveal}
            className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-brand-forest px-6 py-10 text-center text-brand-cream shadow-lg sm:px-10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand-gold/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-14 -left-10 h-44 w-44 rounded-full bg-brand-leaf/20 blur-3xl"
            />
            <h2 className="noto-serif-bengali-normal relative text-2xl sm:text-3xl">
              আজই <span className="text-brand-gold-light">খাঁটি</span> শুরু করুন
            </h2>
            <p className="hind-siliguri-regular relative mx-auto mt-2 max-w-xl text-sm leading-7 text-brand-cream/85 sm:text-base">
              গ্রামের খাঁটি স্বাদ এখন আপনার ঘরে—পণ্য বেছে নিন অথবা যেকোনো
              প্রশ্নে আমাদের সাথে যোগাযোগ করুন।
            </p>
            <div className="relative mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/all-products"
                className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl bg-brand-gold px-5 py-2.5 text-sm text-brand-ink transition-colors hover:bg-brand-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cream focus-visible:ring-offset-2 focus-visible:ring-offset-brand-forest"
              >
                সব পণ্য দেখুন
                <FiArrowRight aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="hind-siliguri-semibold inline-flex items-center gap-2 rounded-xl border border-brand-cream/30 bg-brand-cream/10 px-5 py-2.5 text-sm text-brand-cream transition-colors hover:bg-brand-cream/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cream focus-visible:ring-offset-2 focus-visible:ring-offset-brand-forest"
              >
                যোগাযোগ করুন
              </Link>
            </div>
          </MotionDiv>
        </section>
      </div>
    </MotionConfig>
  );
};

export default AboutUs;
