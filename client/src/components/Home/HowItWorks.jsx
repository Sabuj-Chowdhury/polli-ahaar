// src/components/Home/HowItWorks.jsx
import { FiPackage, FiSearch, FiShield, FiTruck } from "react-icons/fi";
import { formatNumber } from "../../utils/format";

const steps = [
  {
    t: "সরাসরি সংগ্রহ",
    d: "বিশ্বস্ত খামারী/উৎপাদকদের থেকে",
    icon: <FiSearch aria-hidden="true" />,
  },
  {
    t: "গুণগত পরীক্ষা",
    d: "আর্দ্রতা/ভেজাল/অশুদ্ধি চেক",
    icon: <FiShield aria-hidden="true" />,
  },
  {
    t: "স্বচ্ছ প্যাক",
    d: "হাইজিনিক প্যাকিং ও সিল",
    icon: <FiPackage aria-hidden="true" />,
  },
  {
    t: "দ্রুত ডেলিভারি",
    d: "দেশজুড়ে পৌঁছে যাই",
    icon: <FiTruck aria-hidden="true" />,
  },
];

export const HowItWorks = () => {
  return (
    <section className="px-4 py-6 sm:py-10">
      {/* Title */}
      <div className="mx-auto mb-8 max-w-2xl text-center">
        <h2 className="noto-serif-bengali-normal text-2xl text-brand-forest md:text-3xl">
          আমরা কীভাবে <span className="text-brand-leaf">খাঁটি</span> রাখি
        </h2>
        <span
          aria-hidden="true"
          className="mx-auto mt-2.5 block h-1 w-20 rounded-full bg-gradient-to-r from-brand-gold to-brand-leaf"
        />
        <p className="hind-siliguri-regular mt-3 text-sm leading-7 text-brand-neutral-600 sm:text-base">
          গ্রাম থেকে আপনার ঘরে পৌঁছানো পর্যন্ত প্রতিটি ধাপে থাকে যত্ন ও যাচাই।
        </p>
      </div>

      {/* Steps: 01–04 */}
      <ol className="relative mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => {
          const isLastInRowDesktop = i === steps.length - 1;
          return (
            <li
              key={s.t}
              className="relative rounded-2xl border border-brand-border bg-brand-surface px-5 pb-6 pt-9 text-center shadow-sm transition-shadow duration-200 hover:shadow-md"
            >
              {/* Gold numbered step marker */}
              <span className="hind-siliguri-semibold absolute -top-5 left-1/2 inline-flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border-2 border-brand-gold bg-brand-forest text-sm text-brand-gold-light shadow-sm">
                <span aria-hidden="true">
                  {formatNumber(i + 1).padStart(2, "০")}
                </span>
                <span className="sr-only">ধাপ {formatNumber(i + 1)}</span>
              </span>

              {/* Dashed connector to the next step (desktop) */}
              {!isLastInRowDesktop && (
                <span
                  aria-hidden="true"
                  className="absolute -right-5 top-0 hidden w-5 -translate-y-1/2 border-t-2 border-dashed border-brand-gold/60 lg:block"
                />
              )}

              <span
                aria-hidden="true"
                className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary text-2xl text-brand-forest"
              >
                {s.icon}
              </span>

              <h3 className="hind-siliguri-semibold mt-3 text-lg text-brand-ink">
                {s.t}
              </h3>
              <p className="hind-siliguri-regular mt-1.5 text-sm leading-6 text-brand-neutral-600">
                {s.d}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export default HowItWorks;
