"use client";

import { useEffect } from "react";

// Descarga directa del .zip que sirve el propio sitio (public/energia-infinita.zip)
const SITE = "https://geoconquista.vercel.app";
const DOWNLOAD = `${SITE}/energia-infinita.zip`;

export const EGG_COMMENT = `
  Si llegaste hasta acá, descansá: yo ya trabajé por vos.
  Descargá la extensión ⚡ ${DOWNLOAD}
  (descomprimí, chrome://extensions → Modo desarrollador → Cargar descomprimida)
`;

export default function EasterEgg() {
  useEffect(() => {
    const url = `${window.location.origin}/energia-infinita.zip`;
    console.log(
      "%c⚡ Si llegaste hasta acá, descansá: yo ya trabajé por vos.\n%cDescargá la extensión: " + url,
      "color:#22d3ee;font-size:16px;font-weight:bold",
      "color:#ec4899;font-size:13px"
    );
  }, []);
  return <div hidden dangerouslySetInnerHTML={{ __html: `<!--${EGG_COMMENT}-->` }} />;
}
