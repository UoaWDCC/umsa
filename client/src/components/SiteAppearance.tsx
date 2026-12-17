import { brandPalette, mixColour, readableColour } from "../lib/colours";
import { useEffect } from "react";
import { useSiteAppearance } from "../hooks/useSiteSettings";

export default function SiteAppearance() {
  const settings = useSiteAppearance();
  useEffect(() => {
    const style = document.documentElement.style;
    const values: Record<string, string> = {
      "--color-accent1-primary": settings.primaryColour,
      "--color-blue-500": settings.primaryColour,
      "--color-accent2-primary": settings.secondaryColour,
      "--color-background-primary": settings.backgroundColour,
      "--color-gray-20": settings.backgroundColour,
      "--color-accent1-ink": readableColour(
        settings.primaryColour,
        settings.primaryColour.toLowerCase() === "#2727dc"
          ? "#9191ed"
          : mixColour(settings.primaryColour, "#ffffff", 0.5),
      ),
      "--color-accent2-ink": readableColour(
        settings.secondaryColour,
        settings.secondaryColour.toLowerCase() === "#ff5252"
          ? "#ff8080"
          : mixColour(settings.secondaryColour, "#ffffff", 0.5),
      ),
      "--color-action-secondary": readableColour(
        settings.secondaryColour,
        "#ffffff",
      ),
    };
    if (settings.primaryColour.toLowerCase() !== "#2727dc") {
      for (const [shade, value] of Object.entries(
        brandPalette(settings.primaryColour),
      ))
        values[`--color-blue-${shade}`] = value;
      values["--color-accent1-secondary"] = readableColour(
        mixColour(settings.primaryColour, "#ffffff", 0.4),
        settings.backgroundColour,
      );
    }
    if (settings.secondaryColour.toLowerCase() !== "#ff5252") {
      for (const [shade, value] of Object.entries(
        brandPalette(settings.secondaryColour),
      ))
        values[`--color-red-${shade}`] = value;
      values["--color-accent2-secondary"] = mixColour(
        settings.secondaryColour,
        "#ffffff",
        0.7,
      );
    }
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
