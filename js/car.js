// Front-view F1 car as SVG. Colors come from CSS variables (--c1,--c2) so it re-themes instantly.
const carSVG = () => `<svg viewBox="0 0 400 200" xmlns="http://www.w3.org/2000/svg" class="car-svg">
<defs><linearGradient id="bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--c1)"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs>
<rect x="38" y="82" width="62" height="86" rx="12" fill="#0c0c0c"/><rect x="300" y="82" width="62" height="86" rx="12" fill="#0c0c0c"/>
<rect x="46" y="118" width="46" height="5" fill="var(--c2)"/><rect x="308" y="118" width="46" height="5" fill="var(--c2)"/>
<rect x="118" y="26" width="164" height="12" rx="3" fill="#111"/><rect x="116" y="18" width="6" height="30" fill="var(--c1)"/><rect x="278" y="18" width="6" height="30" fill="var(--c1)"/>
<polygon points="108,112 292,112 272,152 128,152" fill="url(#bd)"/>
<polygon points="172,172 228,172 216,64 184,64" fill="var(--c1)"/><polygon points="186,172 214,172 207,70 193,70" fill="url(#bd)"/>
<polygon points="184,64 216,64 209,38 191,38" fill="var(--c1)"/>
<path d="M162,78 Q200,18 238,78" fill="none" stroke="#1b1b1b" stroke-width="9"/><circle cx="200" cy="66" r="13" fill="var(--c2)"/><rect x="190" y="62" width="20" height="7" rx="3" fill="#050505"/>
<rect x="58" y="166" width="284" height="14" rx="3" fill="#111"/><rect x="54" y="148" width="8" height="34" fill="var(--c1)"/><rect x="338" y="148" width="8" height="34" fill="var(--c1)"/>
<rect x="150" y="170" width="100" height="6" fill="var(--c2)"/></svg>`;
