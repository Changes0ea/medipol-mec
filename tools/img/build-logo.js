/**
 * Medipol MEC — logo üreteci (2. Faz, revizyon)
 *
 * Kurumsal kimlik: lacivert zemin, gümüş/buz beyazı tipografi, elektrik mavisi
 * vurgu. Altın/sarı tonu kullanılmaz (önceki tasarım dili).
 *
 * Çıktılar (vektör master + PNG):
 *   assets/logo-icon.svg         kare amblem (uygulama ikonu, favicon)
 *   assets/logo-lockup.svg       yatay kilit (web header/footer)
 *   assets/logo-icon-4096.png    4K raster (mağaza / basın)
 *   assets/logo-icon-1024.png    uygulama ikonu
 *   assets/favicon-512.png / favicon.png
 */
const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");

const ROOT = path.resolve(__dirname, "..", "..");
const SITE = path.join(ROOT, "medipolmec.com");
const FONTS = path.join(__dirname, "..", "fonts");
const FONT_FILES = [
  path.join(FONTS, "InstrumentSerif-Regular.ttf"),
  path.join(FONTS, "InstrumentSerif-Italic.ttf"),
].filter(fs.existsSync);

const C = {
  navyTop: "#0C2140",
  navyBottom: "#040B17",
  navyMid: "#081A33",
  ice: "#EAF2FF",
  silver: "#C8DCF7",
  blue: "#2F6BFF",
  blueSoft: "#7FB4FF",
  white: "#FFFFFF",
};

/* --------------------------------------------------------------- amblem */
function iconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.navyTop}"/>
      <stop offset="0.52" stop-color="${C.navyMid}"/>
      <stop offset="1" stop-color="${C.navyBottom}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.16" r="0.62">
      <stop offset="0" stop-color="#2F6BFF" stop-opacity="0.26"/>
      <stop offset="0.6" stop-color="#2F6BFF" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#2F6BFF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="wm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2F6BFF" stop-opacity="0.30"/>
      <stop offset="1" stop-color="#2F6BFF" stop-opacity="0.06"/>
    </linearGradient>
    <clipPath id="round"><rect x="0" y="0" width="1024" height="1024" rx="228"/></clipPath>
  </defs>

  <g clip-path="url(#round)">
    <rect width="1024" height="1024" fill="url(#bg)"/>
    <rect width="1024" height="1024" fill="url(#glow)"/>

    <!-- arka plan M filigranı -->
    <path d="M 262 812 L 512 214 L 762 812" fill="none" stroke="url(#wm)" stroke-width="112" stroke-linejoin="miter" stroke-linecap="butt"/>
    <path d="M 372 812 L 512 470 L 652 812" fill="none" stroke="#2F6BFF" stroke-opacity="0.10" stroke-width="54"/>

    <!-- ince yay çizgileri -->
    <path d="M 176 214 A 470 470 0 0 1 848 214" fill="none" stroke="${C.silver}" stroke-opacity="0.45" stroke-width="5" stroke-linecap="round"/>
    <path d="M 176 810 A 470 470 0 0 0 848 810" fill="none" stroke="${C.silver}" stroke-opacity="0.35" stroke-width="5" stroke-linecap="round"/>

    <!-- monogram: üçgen içinde M -->
    <g>
      <path d="M 300 300 L 442 640 L 158 640 Z" fill="none" stroke="${C.white}" stroke-width="11" stroke-linejoin="round"/>
      <path d="M 300 372 L 386 566 L 344 566 L 300 462 L 256 566 L 214 566 Z" fill="${C.white}"/>
      <path d="M 300 486 L 330 566 L 270 566 Z" fill="${C.white}" fill-opacity="0.92"/>
    </g>

    <!-- tipografi -->
    <text x="700" y="404" text-anchor="middle" font-family="Instrument Serif" font-size="33"
      letter-spacing="6.2" fill="${C.ice}">MEDIPOL UNIVERSITY</text>
    <text x="700" y="592" text-anchor="middle" font-family="Instrument Serif" font-size="196"
      letter-spacing="10" fill="${C.white}">MEC</text>
    <text x="700" y="682" text-anchor="middle" font-family="Instrument Serif" font-size="26"
      letter-spacing="4.6" fill="${C.ice}">MANAGEMENT AND ECONOMICS CLUB</text>
  </g>

  <rect x="2" y="2" width="1020" height="1020" rx="226" fill="none" stroke="${C.silver}" stroke-opacity="0.14" stroke-width="4"/>
</svg>`;
}

/* --------------------------------------------------------------- kilit */
function lockupSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="360" viewBox="0 0 1240 360">
  <defs>
    <linearGradient id="mono" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.white}"/>
      <stop offset="1" stop-color="${C.silver}"/>
    </linearGradient>
  </defs>
  <g transform="translate(24,26)">
    <path d="M 150 12 L 278 316 L 22 316 Z" fill="none" stroke="url(#mono)" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 150 78 L 228 256 L 189 256 L 150 160 L 111 256 L 72 256 Z" fill="${C.white}"/>
    <path d="M 150 186 L 177 256 L 123 256 Z" fill="${C.white}" fill-opacity="0.95"/>
  </g>

  <text x="352" y="118" font-family="Instrument Serif" font-size="30" letter-spacing="6"
    fill="${C.silver}">MEDIPOL UNIVERSITY</text>
  <text x="348" y="258" font-family="Instrument Serif" font-size="132" letter-spacing="6"
    fill="${C.white}">MEC</text>
  <text x="352" y="306" font-family="Instrument Serif" font-size="23" letter-spacing="4.2"
    fill="${C.blueSoft}">MANAGEMENT AND ECONOMICS CLUB</text>
</svg>`;
}

/* --------------------------------------------------------------- render */
function render(svg, width, out) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: "Instrument Serif" },
    background: "rgba(0,0,0,0)",
  });
  fs.writeFileSync(out, resvg.render().asPng());
  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log(`  ${path.relative(ROOT, out)}  ${width}px  ${kb} KB`);
}

const icon = iconSvg();
const lockup = lockupSvg();

fs.writeFileSync(path.join(SITE, "assets", "logo-icon.svg"), icon);
fs.writeFileSync(path.join(SITE, "assets", "logo-lockup.svg"), lockup);
console.log("SVG master yazıldı.");

render(icon, 4096, path.join(SITE, "assets", "logo-icon-4096.png"));
render(icon, 1024, path.join(SITE, "assets", "logo-icon-1024.png"));
render(icon, 512, path.join(SITE, "assets", "favicon-512.png"));
render(icon, 180, path.join(SITE, "assets", "apple-touch-icon.png"));
render(icon, 64, path.join(SITE, "assets", "favicon.png"));
render(lockup, 1240, path.join(SITE, "assets", "logo-lockup.png"));
render(lockup, 620, path.join(SITE, "assets", "logo-lockup-sm.png"));

/* mobil uygulama varlıkları */
const APP = path.join(ROOT, "mec-app", "assets");
if (fs.existsSync(APP)) {
  render(icon, 1024, path.join(APP, "icon.png"));
  render(icon, 1024, path.join(APP, "splash-icon.png"));
  render(icon, 432, path.join(APP, "android-icon-foreground.png"));
  render(lockup, 1240, path.join(APP, "logo-lockup.png"));
  render(icon, 48, path.join(APP, "favicon.png"));
  console.log("  mobil varlıklar güncellendi");
}
