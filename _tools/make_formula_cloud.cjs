#!/usr/bin/env node
/*
  Builds the faint "formula cloud" drawn behind every page:
  assets/img/formula-cloud-light.svg and assets/img/formula-cloud-dark.svg.

  Each formula is typeset once with MathJax and saved as vector shapes, so the
  site needs no extra fonts or scripts for it. To change the formulas, edit the
  list below and run, from the repository root:

      npm install mathjax-full@3      # once, anywhere on NODE_PATH
      node _tools/make_formula_cloud.cjs

  How faint the cloud is on the page is set by --cloud-opacity in
  assets/css/site.css.
*/
const fs = require("fs");
const path = require("path");
const { mathjax } = require("mathjax-full/js/mathjax.js");
const { TeX } = require("mathjax-full/js/input/tex.js");
const { SVG } = require("mathjax-full/js/output/svg.js");
const { liteAdaptor } = require("mathjax-full/js/adaptors/liteAdaptor.js");
const { RegisterHTMLHandler } = require("mathjax-full/js/handlers/html.js");
const { AllPackages } = require("mathjax-full/js/input/tex/AllPackages.js");

// [TeX, relative size]. Bigger numbers draw bigger.
const FORMULAS = [
  // Limit theorems
  ["\\frac{S_n - n\\mu}{\\sigma\\sqrt{n}} \\xrightarrow{\\;d\\;} \\mathcal{N}(0,1)", 1.5],
  ["\\frac{1}{n}\\sum_{i=1}^{n} X_i \\xrightarrow{\\text{a.s.}} \\mathbb{E}X_1", 1.35],
  ["\\limsup_{t\\to\\infty} \\frac{W_t}{\\sqrt{2t\\log\\log t}} = 1 \\ \\text{a.s.}", 1.1],
  ["\\sum_{n} \\mathbb{P}(A_n) < \\infty \\;\\Rightarrow\\; \\mathbb{P}(A_n \\text{ i.o.}) = 0", 0.95],
  ["\\varphi_X(t) = \\mathbb{E}\\, e^{itX}", 0.9],
  ["\\mathbb{P}(|X-\\mu| \\ge \\varepsilon) \\le \\frac{\\sigma^2}{\\varepsilon^2}", 0.9],
  // Martingales and stopping times
  ["\\sup_n \\mathbb{E}|M_n| < \\infty \\;\\Rightarrow\\; M_n \\to M_\\infty \\ \\text{a.s.}", 1.2],
  ["\\mathbb{P}\\Big(\\max_{k\\le n} M_k \\ge \\lambda\\Big) \\le \\frac{\\mathbb{E}[M_n^+]}{\\lambda}", 1.15],
  ["\\Big\\| \\max_{k\\le n} |M_k| \\Big\\|_p \\le \\frac{p}{p-1}\\, \\|M_n\\|_p", 1.05],
  ["\\{\\tau \\le t\\} \\in \\mathcal{F}_t", 1.0],
  ["\\mathbb{E}[M_\\tau] = \\mathbb{E}[M_0]", 1.0],
  ["\\mathbb{E}\\Big[\\sum_{i=1}^{\\tau} X_i\\Big] = \\mathbb{E}[\\tau]\\,\\mathbb{E}[X_1]", 0.95],
  ["\\mathbb{E}\\big[\\mathbb{E}[X \\mid \\mathcal{G}]\\big] = \\mathbb{E}X", 0.9],
  ["\\mathbb{E}\\Big[\\sup_{s\\le t}|M_s|^p\\Big] \\asymp_p \\mathbb{E}\\big[\\langle M\\rangle_t^{p/2}\\big]", 1.0],
  // Brownian motion
  ["W_t - W_s \\sim \\mathcal{N}(0,\\, t-s)", 1.1],
  ["\\mathbb{E}[W_s W_t] = s \\wedge t", 1.0],
  ["\\langle W \\rangle_t = t", 1.05],
  ["\\mathbb{P}\\Big(\\sup_{s\\le t} W_s \\ge a\\Big) = 2\\,\\mathbb{P}(W_t \\ge a)", 1.05],
  ["\\mathbb{E}|X_t - X_s|^{\\alpha} \\le C\\,|t-s|^{1+\\beta}", 0.95],
  // Stochastic calculus and SDEs
  ["df(X_t) = f'(X_t)\\,dX_t + \\tfrac12 f''(X_t)\\,d\\langle X\\rangle_t", 1.45],
  ["\\mathbb{E}\\Big[\\Big(\\int_0^t H_s\\,dW_s\\Big)^2\\Big] = \\mathbb{E}\\int_0^t H_s^2\\,ds", 1.1],
  ["\\frac{d\\mathbb{Q}}{d\\mathbb{P}}\\Big|_{\\mathcal{F}_t} = \\exp\\Big(\\int_0^t \\theta_s\\,dW_s - \\frac12\\int_0^t \\theta_s^2\\,ds\\Big)", 1.25],
  ["\\widetilde W_t = W_t - \\int_0^t \\theta_s\\,ds", 0.95],
  ["dX_t = b(t, X_t)\\,dt + \\sigma(t, X_t)\\,dW_t", 1.35],
  ["dX_t = -\\theta X_t\\,dt + \\sigma\\,dW_t", 1.0],
  ["S_t = S_0\\, e^{(\\mu - \\frac12\\sigma^2)t + \\sigma W_t}", 1.0],
  ["\\mathcal{L}f = b\\cdot\\nabla f + \\tfrac12\\operatorname{tr}\\big(\\sigma\\sigma^{\\top}\\nabla^2 f\\big)", 1.0],
  ["\\partial_t p = -\\nabla\\cdot(b\\,p) + \\tfrac12\\sum_{i,j}\\partial_{ij}\\big((\\sigma\\sigma^{\\top})_{ij}\\,p\\big)", 1.05],
  ["u(t,x) = \\mathbb{E}_x\\Big[e^{-\\int_0^t V(B_s)\\,ds} f(B_t)\\Big]", 1.05],
  // SPDEs
  ["\\partial_t u = \\Delta u + \\sigma(u)\\,\\dot W(t,x)", 1.3],
  ["u(t,x) = \\int p_t(x-y)\\,u_0(y)\\,dy + \\int_0^t\\!\\!\\int p_{t-s}(x-y)\\,\\sigma(u(s,y))\\,W(ds\\,dy)", 1.0],
  // Optimal transport
  ["W_p(\\mu,\\nu) = \\Big(\\inf_{\\pi\\in\\Pi(\\mu,\\nu)} \\int \\|x-y\\|^p\\, d\\pi(x,y)\\Big)^{1/p}", 1.45],
  ["W_1(\\mu,\\nu) = \\sup_{\\operatorname{Lip}(f)\\le 1} \\int f\\, d(\\mu-\\nu)", 1.1],
  ["\\inf_{T_{\\#}\\mu = \\nu} \\int c\\big(x, T(x)\\big)\\, d\\mu(x)", 1.05],
  ["T = \\nabla\\varphi, \\quad \\varphi \\text{ convex}", 0.95],
  ["\\partial_t \\rho_t + \\nabla\\cdot(\\rho_t v_t) = 0", 1.05],
  ["W_2^2(\\mu_0,\\mu_1) = \\inf \\int_0^1\\!\\!\\int |v_t|^2\\, d\\rho_t\\, dt", 1.05],
  ["\\min_{\\pi} \\int c\\, d\\pi + \\varepsilon\\, \\mathrm{KL}(\\pi \\,\\|\\, \\mu\\otimes\\nu)", 0.95],
  // Measure and spatial statistics
  ["\\nu(A) = \\int_A f\\, d\\mu", 0.9],
  ["K(h) = \\frac{\\sigma^2 (\\alpha h)^{\\nu}}{\\Gamma(\\nu)\\,2^{\\nu-1}}\\, \\mathcal{K}_\\nu(\\alpha h)", 1.15],
];

const TILE_W = 1600, TILE_H = 1150, MARGIN = 28, BASE_PX = 21, SEED = 7;
const COLORS = { light: "#16203a", dark: "#e6e9f0" };

let s = SEED;
const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const doc = mathjax.document("", {
  InputJax: new TeX({ packages: AllPackages }),
  OutputJax: new SVG({ fontCache: "local" }),
});

// Typeset each formula, measure it from its viewBox (1000 units = 1em).
const items = FORMULAS.map(([tex, size], i) => {
  const svg = adaptor.innerHTML(doc.convert(tex, { display: true }));
  const vb = /viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg);
  const em = BASE_PX * size;
  return {
    svg, size,
    w: (parseFloat(vb[3]) / 1000) * em,
    h: (parseFloat(vb[4]) / 1000) * em,
    angle: rand() < 0.3 ? (rand() * 2 - 1) * 7 : 0,
  };
});

// Scatter them, largest first, without overlaps.
const placed = [];
const overlaps = (a) =>
  placed.some((b) => a.x < b.x + b.w + MARGIN && b.x < a.x + a.w + MARGIN &&
                     a.y < b.y + b.h + MARGIN && b.y < a.y + a.h + MARGIN);
for (const it of [...items].sort((a, b) => b.w * b.h - a.w * a.h)) {
  for (let tries = 0; tries < 4000; tries++) {
    const x = MARGIN + rand() * (TILE_W - it.w - 2 * MARGIN);
    const y = MARGIN + rand() * (TILE_H - it.h - 2 * MARGIN);
    const cand = { ...it, x, y };
    if (!overlaps(cand)) { placed.push(cand); break; }
  }
}
if (placed.length < items.length) console.warn(`placed ${placed.length} of ${items.length}; enlarge the tile`);

function build(color) {
  const parts = placed.map((p) => {
    const inner = p.svg
      .replace(/^<svg([^>]*)>/, (tag, attrs) => `<svg${attrs.replace(/ (width|height)="[^"]*"/g, "")}>`)
      .replace(/<svg /, `<svg x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" width="${p.w.toFixed(1)}" height="${p.h.toFixed(1)}" `)
      .replace(/ style="[^"]*"/, "")
      .replace(/currentColor/g, color);
    if (!p.angle) return inner;
    const cx = (p.x + p.w / 2).toFixed(1), cy = (p.y + p.h / 2).toFixed(1);
    return `<g transform="rotate(${p.angle.toFixed(1)} ${cx} ${cy})">${inner}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${TILE_W} ${TILE_H}" width="${TILE_W}" height="${TILE_H}">\n${parts.join("\n")}\n</svg>\n`;
}

const out = path.join(__dirname, "..", "assets", "img");
for (const [name, color] of Object.entries(COLORS)) {
  const file = path.join(out, `formula-cloud-${name}.svg`);
  fs.writeFileSync(file, build(color));
  console.log(`wrote ${path.relative(process.cwd(), file)} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
}
