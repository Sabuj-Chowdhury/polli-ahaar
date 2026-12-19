// src/components/Home/WhyChooseUs.jsx
import { Link } from "react-router";
import { FiArrowRight, FiRefreshCcw, FiShield, FiTruck } from "react-icons/fi";
import { LuLeaf } from "react-icons/lu";

const features = [
  {
    icon: <FiShield className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />,
    title: "১০০% খাঁটি পণ্য",
    desc: "বিশ্বস্ত উৎস থেকে সংগ্রহ—কোনো ভেজাল নয়, মান নিয়ন্ত্রণে আপোস নয়।",
  },
  {
    icon: <FiTruck className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />,
    title: "সারা দেশে ডেলিভারি",
    desc: "দ্রুত ও নিরাপদ ডেলিভারি—শহর হোক বা গ্রাম, আপনার দোরগোড়ায়।",
  },
  {
    icon: <LuLeaf className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />,
    title: "অর্গানিক ও স্বাস্থ্যসম্মত",
    desc: "প্রিজারভেটিভ-মুক্ত, প্রকৃতির আসল স্বাদ ও পুষ্টিগুণ অক্ষুণ্ন।",
  },
  {
    icon: (
      <FiRefreshCcw className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
    ),
    title: "সহজ রিটার্ন নীতি",
    desc: "প্রোডাক্ট নিয়ে সমস্যা? নির্দিষ্ট সময়ের ভিতর ঝামেলাহীন রিটার্ন।",
  },
];

const WhyChooseUs = () => {
  return (
    <section className="bg-brand-surface">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
        {/* Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="noto-serif-bengali-normal text-2xl text-brand-forest sm:text-3xl">
            কেন আমাদের বেছে নিবেন?
          </h2>
          <span
            aria-hidden="true"
            className="mx-auto mt-2.5 block h-1 w-20 rounded-full bg-gradient-to-r from-brand-gold to-brand-leaf"
          />
          <p className="hind-siliguri-regular mt-3 leading-7 text-brand-neutral-600">
            আমরা প্রতিশ্রুতি দিই খাঁটি, নিরাপদ ও ন্যায্য দামের গ্রামীণ
            খাদ্যপণ্য—আপনার পরিবারের জন্য।
          </p>
        </div>

        {/* Feature grid: 2 columns on mobile */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="flex h-full flex-col rounded-2xl border border-brand-border bg-brand-cream/60 p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6"
            >
              <span
                aria-hidden="true"
                className="inline-flex w-fit items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-secondary p-2.5 text-brand-forest sm:p-3"
              >
                {f.icon}
              </span>

              <h3 className="hind-siliguri-semibold mt-3 text-base leading-snug text-brand-ink sm:mt-4 sm:text-lg">
                {f.title}
              </h3>

              <p className="hind-siliguri-regular mt-1.5 flex-1 text-xs leading-6 text-brand-neutral-600 sm:mt-2 sm:text-sm">
                {f.desc}
              </p>

              <span
                aria-hidden="true"
                className="mt-3 block h-1 w-10 rounded-full bg-gradient-to-r from-brand-gold to-brand-leaf sm:mt-4"
              />
            </div>
          ))}
        </div>

        {/* CTA strip */}
        <div className="relative mt-8 flex flex-col items-center justify-between gap-4 overflow-hidden rounded-2xl bg-brand-forest px-5 py-6 text-center text-brand-cream shadow-sm sm:mt-10 sm:flex-row sm:px-7 sm:text-left">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-brand-gold/20 blur-2xl"
          />
          <p className="hind-siliguri-regular relative text-sm leading-7 sm:text-base">
            খাঁটি পণ্যের নিশ্চয়তা পেতে এখনই অর্ডার করুন —{" "}
            <span className="hind-siliguri-semibold text-brand-gold-light">
              আপনার স্বাস্থ্য, আমাদের অঙ্গীকার।
            </span>
          </p>

          <Link
            to="/all-products"
            className="hind-siliguri-semibold group relative inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-gold px-5 py-2.5 text-sm text-brand-ink transition-colors hover:bg-brand-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cream focus-visible:ring-offset-2 focus-visible:ring-offset-brand-forest"
          >
            সব পণ্য দেখুন
            <FiArrowRight
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
            />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
