import { useEffect } from "react";
import { useSiteSettings } from "../context/SiteSettingsContext";

export function PageMeta({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { settings } = useSiteSettings();

  useEffect(() => {
    document.title = `${title} | ${settings.business_name}`;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.append(meta);
    }
    meta.content = description;
  }, [title, description, settings.business_name]);

  return null;
}
