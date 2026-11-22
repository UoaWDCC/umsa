import { useEffect } from "react";
import { useSiteAppearance } from "../hooks/useSiteSettings";

export default function SiteAppearance() {
  const settings = useSiteAppearance();
  useEffect(() => {
    const style = document.documentElement.style;
    const values = {
      "--color-accent1-primary": settings.primaryColour,
      "--color-blue-500": settings.primaryColour,
      "--color-accent2-primary": settings.secondaryColour,
      "--color-background-primary": settings.backgroundColour,
      "--color-gray-20": settings.backgroundColour,
    };
    for (const [key, value] of Object.entries(values))
      style.setProperty(key, value);
    return () => {
      for (const key of Object.keys(values)) style.removeProperty(key);
    };
  }, [
    settings.primaryColour,
    settings.secondaryColour,
    settings.backgroundColour,
  ]);
  return null;
}
