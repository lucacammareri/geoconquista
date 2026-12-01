"use client";

import { useEffect } from "react";

const LINK = "https://github.com/lucacammareri/geoconquista/tree/main/hacks/energia-infinita";

export const EGG_COMMENT = `
  Si llegaste hasta acá, descansá: yo ya trabajé por vos.
  Tomá tu premio ⚡ ${LINK}
`;

export default function EasterEgg() {
  useEffect(() => {
    console.log(
      "%c⚡ Si llegaste hasta acá, descansá: yo ya trabajé por vos.\n%c" + LINK,
      "color:#22d3ee;font-size:16px;font-weight:bold",
      "color:#ec4899;font-size:13px"
    );
  }, []);
  return <div hidden dangerouslySetInnerHTML={{ __html: `<!--${EGG_COMMENT}-->` }} />;
}
