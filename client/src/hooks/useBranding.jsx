import { useContext } from "react";
import BrandingContext from "../context/BrandingContext";

const useBranding = () => {
  const branding = useContext(BrandingContext);

  if (!branding) {
    throw new Error("useBranding must be used within a BrandingProvider");
  }

  return branding;
};

export default useBranding;
