"use client";

import { useEffect } from "react";

export function ThemeFavicon() {
  useEffect(() => {
    document
      .querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')
      .forEach((icon) => {
        icon.href = "/images/centroid-logo-white.png";
      });
  }, []);

  return null;
}
