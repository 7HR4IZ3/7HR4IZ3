/** The made-up web page that gets annotated: two files, as a dev server would serve them. */
export type Files = Record<"index.html" | "styles.css", string>;
const kite = (name: string, at = 1) => `<svg class="${name}" viewBox="0 0 120 150" aria-hidden="true">
        <path class="left" d="M60 6 14 52h46z" />
        <path class="right" d="M60 6l46 46H60z" />
        <path class="low" d="M14 52h46v${at === 1 ? 58 : 50}z" />
        <path class="tip" d="M106 52H60v${at === 1 ? 58 : 50}z" />
        <path class="tail" d="M60 ${at === 1 ? 110 : 102}c10 9-9 14 2 22s-4 12 3 16" />
      </svg>`;
export const page = (small: boolean): Files => ({
  "index.html": `<header class="top">
  <a class="logo">Updraft</a>
  <nav class="links">
    <a>Kites</a>
    <a>Wind</a>
    <a>Repairs</a>
  </nav>
</header>
<main>
  <section class="hero">
    <div class="words">
      <h1 class="title">Kites for light wind</h1>
      <p class="lead">Paper, cane and four metres of tail.</p>
      <div class="actions">
        <button class="buy">Click here</button>
        <button class="plain">See the tails</button>
      </div>
    </div>
    <div class="sky">
      ${kite("kite")}
    </div>
  </section>
  <section class="shelf">
    <article class="card moth">
      ${kite("small", 2)}
      <h2 class="name">Moth</h2>
      <p class="price">$38</p>
    </article>
    <article class="card heron">
      ${kite("small", 2)}
      <h2 class="name">Heron</h2>
      <p class="price">$54</p>
    </article>
    <article class="card comet">
      ${kite("small", 2)}
      <h2 class="name">Comet</h2>
      <p class="price">$61</p>
    </article>
  </section>
</main>
`,
  "styles.css": `body {
  background: #f5f1e6;
  color: #1c2a4f;
  font-size: 15px;
}
.top {
  padding: ${small ? "9px 16px" : "18px 30px"};
}
.logo {
  font-size: ${small ? 17 : 21}px;
  font-weight: 700;
}
.links {
  gap: ${small ? 14 : 24}px;
  font-size: 13px;
}
.hero {
  padding: ${small ? "8px 16px 18px" : "34px 30px 44px"};
  gap: ${small ? 8 : 24}px;
}
.title {
  font-size: ${small ? 29 : 52}px;
  font-weight: 700;
}
.lead {
  font-size: ${small ? 13 : 17}px;
  color: #56617f;
}
.actions {
  gap: ${small ? 6 : 10}px;
}
.buy {
  background: #a9adb8;
  color: #ffffff;
  font-size: ${small ? 12 : 13}px;
  padding: ${small ? "7px 11px" : "8px 13px"};
  border-radius: 4px;
}
.plain {
  color: #1c2a4f;
  font-size: ${small ? 12 : 13}px;
  padding: ${small ? "7px 8px" : "8px 12px"};
}
.sky {
  background: #bfdcea;
  border-radius: ${small ? 14 : 20}px;
}
.kite {
  width: ${small ? 92 : 190}px;
}
.left { fill: #e4572e; }
.right { fill: #f2b632; }
.low { fill: #f2b632; }
.tip { fill: #1c2a4f; }
.shelf {
  padding: ${small ? "0 16px 70px" : "0 30px 84px"};
  gap: ${small ? 8 : 16}px;
}
.card {
  background: #ffffff;
  border-radius: 12px;
  padding: ${small ? 11 : 18}px;
}
.small {
  width: ${small ? 42 : 66}px;
}
.name {
  font-size: ${small ? 14 : 17}px;
}
.price {
  font-size: 13px;
  color: #56617f;
}
`,
});
/** What never changes: the frame around the two files. */
export const base = `*{box-sizing:border-box;margin:0}html{height:100%;scrollbar-width:none}body{min-height:100%;font-family:Avenir Next,Avenir,Nunito Sans,"Segoe UI",Inter,system-ui,sans-serif;line-height:1.4;overflow-x:hidden;-webkit-tap-highlight-color:transparent}button{font:inherit;color:inherit;background:none;border:0;cursor:inherit;white-space:nowrap}a{cursor:inherit}.top,.links,.actions,.shelf{display:flex;align-items:center}.top{justify-content:space-between}.hero{display:flex;align-items:stretch}.words{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}.title{line-height:1.04;letter-spacing:-.025em;text-wrap:balance}.lead{margin-top:.5em}.actions{margin-top:13px;flex-wrap:wrap}.buy,.plain{font-weight:600;line-height:1.35}.plain{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}.sky{flex:0 0 36%;display:grid;place-items:center;padding:12px;min-height:130px}.kite,.small{display:block;height:auto;max-width:100%;transform:rotate(9deg)}.tail{fill:none;stroke:#1c2a4f;stroke-width:2.500}.shelf{align-items:stretch}.card{flex:1;min-width:0}.small{transform:none;margin-bottom:8px}.heron .left,.comet .tip{fill:#2a8c82}.heron .tip{fill:#e4572e}.comet .left{fill:#f2b632}.comet .low{fill:#e4572e}.name{font-weight:700;line-height:1.3}header,main{user-select:none;-webkit-user-select:none}.orb-list{max-height:min(200px,calc(100vh - 184px))!important}@media (max-height:300px){.orb-empty{padding:7px 12px!important}}.hmr *{transition:all .35s ease}@media (pointer:coarse){[data-annotate-popup] .ac-popup-textarea{font-size:16px!important}[data-annotate-popup] .ac-popup-icon-btn,.orb-item-btn,.orb-toggle{position:relative}[data-annotate-popup] .ac-popup-icon-btn::after,.orb-item-btn::after,.orb-toggle::after{content:"";position:absolute;inset:-7px -4px}}[data-annotate-orb] button:focus-visible,[data-annotate-popup] button:focus-visible{outline:2px solid #3b82f6;outline-offset:2px}`;
