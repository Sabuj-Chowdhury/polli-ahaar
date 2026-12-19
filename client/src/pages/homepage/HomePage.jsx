// src/pages/homepage/HomePage.jsx
import { MotionConfig, motion } from "motion/react";

import Hero from "../../components/Home/Hero";
import { WeeklyPicks } from "../../components/Home/WeeklyPicks";
import { HowItWorks } from "../../components/Home/HowItWorks";
import WhyChooseUs from "../../components/Home/WhyChooseUs";
import { ReviewsMarquee } from "../../components/Home/ReviewsMarquee";
import FinalCta from "../../components/Home/FinalCta";

const MotionDiv = motion.div;

// Single, light scroll-reveal wrapper for each homepage section.
// Sections themselves do not add competing whileInView animations.
const Reveal = ({ children, delay = 0 }) => (
  <MotionDiv
    initial={{ opacity: 0, y: 14 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12, margin: "0px 0px -8% 0px" }}
    transition={{ duration: 0.45, ease: "easeOut", delay }}
  >
    {children}
  </MotionDiv>
);

const HomePage = () => {
  return (
    // Respect OS-level reduced motion for every motion component on the page
    <MotionConfig reducedMotion="user">
      <div className="mx-auto mt-1 max-w-7xl sm:mt-3">
        {/* Hero animates itself on mount (no double wrapper animation) */}
        <Hero />

        <Reveal>
          <WeeklyPicks />
        </Reveal>

        <Reveal delay={0.04}>
          <HowItWorks />
        </Reveal>

        <Reveal delay={0.04}>
          <WhyChooseUs />
        </Reveal>

        <Reveal delay={0.04}>
          <ReviewsMarquee />
        </Reveal>

        <Reveal delay={0.04}>
          <FinalCta />
        </Reveal>
      </div>
    </MotionConfig>
  );
};

export default HomePage;
