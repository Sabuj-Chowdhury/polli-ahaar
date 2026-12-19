const SectionTitle = ({
  heading,
  subtitle,
  as: Heading = "h2",
  className = "",
}) => {
  const Tag = Heading || "h2";
  return (
    <div className={`mx-auto my-5 w-full max-w-3xl text-center sm:my-7 ${className}`}>
      <Tag className="noto-serif-bengali-normal text-2xl text-brand-forest md:text-4xl">
        {heading}
      </Tag>
      <span
        aria-hidden="true"
        className="mx-auto mt-2.5 block h-1 w-16 rounded-full bg-gradient-to-r from-brand-gold to-brand-leaf sm:w-20"
      />
      {subtitle && (
        <p className="hind-siliguri-regular mx-auto mt-3 max-w-2xl text-sm leading-7 text-brand-neutral-600 sm:text-base">
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default SectionTitle;
