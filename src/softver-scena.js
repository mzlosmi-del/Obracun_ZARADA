// src/softver-scena.js — the scroll-driven scene on /softver-po-meri.
//
// Plain canvas + DOM, no animation library. SoftverPoMeri.jsx renders all the
// text (so it is in the prerendered HTML); this file only moves it and draws the
// town behind it. It finds its elements by data-s="…" attributes.
//
// Imported ONLY by SoftverPoMeri.jsx, so it stays in that route's lazy chunk.
// Never import it from a statically loaded module — see the note in that file.
//
// ⚠️ React renders the markup once and this file then owns the inline styles and
// the changing numbers. Do not bind those elements to React state.
//
// The example company, orders and figures are invented and labelled as such on
// the page. They must stay internally consistent:
//   12 × 8.500 = 102.000 · PDV 20% = 20.400 · total 122.400
//   stock 22 − 12 = 10, minimum 15, purchase 20
//   cost = 4.200 + 900 + 500 + 290.000 / quantity (break-even at 100)
//   free to promise = 10 − 6 = 4, then + 20 on Thursday = 24

export const CAPS = [
  "Početak",
  "Kupci i artikli",
  "Porudžbina",
  "Isporuka i faktura",
  "Zalihe i nabavka",
  "Troškovi",
  "Rokovi",
  "Vaša firma",
];
// Length of each step, in screens.
const DUR = [0.7, 1.05, 0.85, 1.15, 1.15, 1.35, 1.2, 1.05];
// Where each step after the first begins, 0–1. Used for the marks on the scroll bar.
export const MARKS = DUR.map((_, i) => DUR.slice(0, i).reduce((a, b) => a + b, 0) / DUR.reduce((a, b) => a + b)).slice(1);
// Free-to-promise quantity per weekday, shown in the "Rokovi" card.
export const FREE = [4, 4, 4, 24, 24];

// root: the <section> with the stage. onEnd: called while the last slide is open.
// Returns { setHot(ids), destroy() }.
export function mountScena(root, { onEnd } = {}) {
  const ac = new AbortController(),
    { signal } = ac;
  // ── helpers
  const q = (n) => root.querySelector(`[data-s="${n}"]`),
    qa = (n) => [...root.querySelectorAll(`[data-s="${n}"]`)];
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    R = (v, a, b) => cl((v - a) / (b - a)),
    mix = (a, b, t) => a + (b - a) * t;
  const out = (t) => 1 - (1 - t) ** 3,
    sm = (t) => t * t * (3 - 2 * t),
    num = (n) => Math.round(n).toLocaleString("de-DE");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── isometric renderer: every shape is three shaded faces on a 2D canvas
  const cv = q("canvas"),
    ctx = cv.getContext("2d"),
    stage = root,
    pin = q("pin");
  const C = 0.866,
    S = 0.5;
  let W = 0,
    H = 0,
    dpr = 1,
    u = 40,
    ox = 0,
    oy = 0,
    reg = {},
    mob = false;
  const P = (x, y, z = 0) => [ox + (x - y) * C * u, oy + ((x + y) * S - z) * u];
  const M = {
    // top, left face, right face
    white: ["#ffffff", "#dde7ff", "#a8c0f6"],
    plat: ["#e4ecff", "#b4c9fa", "#86a6ef"],
    gold: ["#ffd955", "#f7bc22", "#d8950d"],
    mid: ["#7ea4f4", "#5d8bec", "#3f70da"],
    soft: ["#a9c3fa", "#8fb0f5", "#6d94ea"],
    pale: ["#dbe6ff", "#c3d3fa", "#9db8f4"],
    dark: ["#1c469f", "#0b2f86", "#07246b"],
  };
  // CanvasRenderingContext2D.roundRect is missing before Safari 16 — a throw here would kill every frame.
  const rr = (x, y, w, h, r) => {
    const [a, b, c, d] = Array.isArray(r) ? r : [r, r, r, r];
    ctx.moveTo(x + a, y);
    ctx.arcTo(x + w, y, x + w, y + h, b);
    ctx.arcTo(x + w, y + h, x, y + h, c);
    ctx.arcTo(x, y + h, x, y, d);
    ctx.arcTo(x, y, x + w, y, a);
    ctx.closePath();
  };
  const poly = (p, f) => {
    ctx.beginPath();
    p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = f;
    ctx.lineWidth = 0.6;
    ctx.fill();
    ctx.stroke();
  };
  const box = (x, y, z, w, d, h, m) => {
    if (h <= 0.001) return;
    const [a, b, c] = M[m],
      X = x + w,
      Y = y + d,
      Z = z + h;
    poly([P(x, Y, Z), P(X, Y, Z), P(X, Y, z), P(x, Y, z)], b);
    poly([P(X, y, Z), P(X, Y, Z), P(X, Y, z), P(X, y, z)], c);
    poly([P(x, y, Z), P(X, y, Z), P(X, Y, Z), P(x, Y, Z)], a);
  };
  const shade = (x, y, z, w, d, l) =>
    poly(
      [P(x, y, z), P(x + w + l, y, z), P(x + w + l, y + d * 0.86, z), P(x + w, y + d, z), P(x, y + d, z)],
      "rgba(11,47,134,.2)",
    );
  // draw on a face or the ground; the unit is 1/100 of a grid step
  const plane = (x, y, z, m, fn) => {
    const [a, b] = P(x, y, z);
    ctx.save();
    ctx.transform((m[0] * u) / 100, (m[1] * u) / 100, (m[2] * u) / 100, (m[3] * u) / 100, a, b);
    fn(ctx);
    ctx.restore();
  };
  const FY = [C, S, 0, 1],
    FX = [C, -S, 0, 1],
    GR = [C, S, -C, S];
  const bar = (c, x, y, w, h, f) => {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  };
  const crate = (x, y, z, s = 0.5, m = "gold") => {
    box(x, y, z, s, s, s * 0.82, m);
    plane(x, y + s, z + s * 0.82, FY, (c) => bar(c, 0, s * 34, s * 100, s * 9, "#d8950d"));
  };
  const chair = (x, y, z, m) => {
    for (const [a, b] of [
      [0, 0],
      [0.5, 0],
      [0, 0.5],
      [0.5, 0.5],
    ])
      box(x + a, y + b, z, 0.09, 0.09, 0.5, m);
    box(x, y, z + 0.5, 0.6, 0.6, 0.09, m);
    box(x, y, z + 0.59, 0.6, 0.09, 0.62, m);
  };
  const wheel = (x, y, z) => {
    const [a, b] = P(x, y, z);
    ctx.beginPath();
    ctx.ellipse(a, b, 0.17 * u, 0.2 * u, 0, 0, 7);
    ctx.fillStyle = "#07246b";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(a, b, 0.07 * u, 0.08 * u, 0, 0, 7);
    ctx.fillStyle = "#dde7ff";
    ctx.fill();
  };
  const truck = (x, y, n) => {
    n = Math.round(n);
    shade(x, y, 0, 3.1, 1, 0.3);
    box(x, y, 0.22, 2.2, 1, 0.14, "dark");
    let k = 0;
    for (let l = 0; l < 2; l++)
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 4; i++) if (k++ < n) crate(x + 0.05 + i * 0.53, y + 0.02 + r * 0.48, 0.36 + l * 0.42, 0.48);
    box(x + 2.28, y, 0.22, 0.82, 1, 1.02, "white");
    plane(x + 3.1, y + 1, 1.14, FX, (c) => bar(c, 12, 4, 76, 40, "#0b2f86"));
    plane(x + 2.45, y + 1, 1.12, FY, (c) => bar(c, 0, 0, 42, 34, "#0b2f86"));
    wheel(x + 0.5, y + 1.01, 0.2);
    wheel(x + 2.6, y + 1.01, 0.2);
  };

  // ── the town: every lot is one module. LOT = [column, row, label]
  const LOT = {
    sajt: [1, -1, "Sajt"],
    troskovi: [0, 0, "Troškovi"],
    kupci: [1, 0, "Kupci"],
    fakture: [2, 0, "Fakture"],
    artikli: [0, 1, "Artikli"],
    firma: [1, 1, "Porudžbine"],
    isporuke: [2, 1, "Isporuke"],
    nabavka: [0, 2, "Nabavka"],
    zalihe: [1, 2, "Zalihe"],
    rokovi: [2, 2, "Rokovi"],
  };
  const L0 = 4.2;
  let st = { b: {} },
    hot = [];
  const drop = (b, k, n, fn) => {
    const e = out(R(b, 0.25 + (0.4 * k) / n, 0.6 + (0.4 * k) / n));
    if (e <= 0) return;
    ctx.globalAlpha = e;
    fn((1 - e) * 1.5);
    ctx.globalAlpha = 1;
  };
  const IN = {
    sajt(x, y, z, b) {
      drop(b, 0, 1, (q) => {
        box(x + 0.4, y + 1.4, z + q, 3.4, 0.2, 2.5, "white");
        plane(x + 0.4, y + 1.6, z + q + 2.5, FY, (c) => {
          bar(c, 0, 0, 340, 34, "#0b2f86");
          for (let i = 0; i < 3; i++) bar(c, 14 + i * 20, 12, 10, 10, "#dde7ff");
          bar(c, 22, 56, 150, 22, "#1452d6");
          bar(c, 22, 92, 120, 9, "#a8c0f6");
          bar(c, 22, 110, 135, 9, "#a8c0f6");
          bar(c, 22, 150, 90, 32, "#ffcf33");
          bar(c, 200, 56, 118, 130, "#c3d3fa");
          bar(c, 22, 206, 296, 9, "#dde7ff");
        });
      });
    },
    kupci(x, y, z, b) {
      let k = 0;
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 3; i++)
          drop(b, k++, 6, (q) => {
            const X = x + 0.3 + i * 1.25,
              Y = y + 0.7 + r * 1.45;
            shade(X, Y, z, 1.05, 0.14, 0.35);
            box(X, Y, z + q, 1.05, 0.14, 1.35, r && i == 1 ? "gold" : "white");
            plane(X, Y + 0.14, z + q + 1.35, FY, (c) => {
              c.fillStyle = "#1452d6";
              c.beginPath();
              c.arc(52, 38, 17, 0, 7);
              c.fill();
              c.beginPath();
              c.arc(52, 86, 30, Math.PI, 0);
              c.fill();
              bar(c, 20, 100, 65, 8, "#5d8bec");
              bar(c, 20, 114, 45, 8, "#8fb0f5");
            });
          });
    },
    artikli(x, y, z, b) {
      [
        ["white", 0.35, 0.5],
        ["white", 2.3, 0.5],
        ["gold", 1.35, 1.9],
      ].forEach(([m, a, c], k) =>
        drop(b, k, 3, (q) => {
          shade(x + a, y + c, z, 1.25, 1.25, 0.3);
          box(x + a, y + c, z + q, 1.25, 1.25, 0.32, "soft");
          if (k == 1) {
            const X = x + a + 0.12,
              Y = y + c + 0.12,
              Z = z + q + 0.32;
            for (const [i, j] of [
              [0, 0],
              [0.9, 0],
              [0, 0.9],
              [0.9, 0.9],
            ])
              box(X + i, Y + j, Z, 0.1, 0.1, 0.72, m);
            box(X - 0.05, Y - 0.05, Z + 0.72, 1.1, 1.1, 0.12, m);
          } else chair(x + a + 0.32, y + c + 0.32, z + q + 0.32, m);
        }),
      );
    },
    firma(x, y, z, b) {
      const X = x + 0.35,
        Y = y + 0.45,
        w = 2.7,
        d = 2.5,
        f = 0.8,
        n = st.floors,
        h = f * n;
      shade(X, Y, z, w, d, Math.min(1.2, 0.5 + h * 0.2));
      box(X, Y, z, w, d, h, "white");
      for (let i = 0; i < n - 0.4; i++) {
        const a = cl(n - i);
        ctx.globalAlpha = a;
        plane(X, Y + d, z + (i + 1) * f, FY, (c) => {
          for (let j = 0; j < 3; j++)
            if (i || j != 1) bar(c, 28 + j * 82, 26, 50, 38, "#1452d6");
            else bar(c, 108, 22, 54, 73, "#0b2f86");
        });
        plane(X + w, Y + d, z + (i + 1) * f, FX, (c) => {
          for (let j = 0; j < 2; j++) bar(c, 38 + j * 104, 26, 62, 38, "#1c469f");
        });
        ctx.globalAlpha = 1;
      }
      const t = z + h,
        r = 0.85,
        o = 0.14;
      poly([P(X + w + o, Y - o, t), P(X + w + o, Y + d + o, t), P(X + w + o, Y + d / 2, t + r)], "#a8c0f6");
      poly(
        [P(X - o, Y + d + o, t), P(X + w + o, Y + d + o, t), P(X + w + o, Y + d / 2, t + r), P(X - o, Y + d / 2, t + r)],
        "#0b2f86",
      );
      drop(b, 0, 2, (q) => {
        box(x + 3.45, y + 0.8, z + q, 0.14, 2.1, 1.7, "white");
        plane(x + 3.59, y + 2.9, z + q + 1.7, FX, (c) => {
          bar(c, 16, 16, 110, 16, "#1452d6");
          for (let i = 0; i < 5; i++) {
            bar(c, 16, 48 + i * 23, 12, 12, i == 2 ? "#ffcf33" : "#5d8bec");
            bar(c, 38, 50 + i * 23, 140 - (i % 3) * 22, 8, "#8fb0f5");
          }
        });
      });
    },
    isporuke(x, y, z, b) {
      drop(b, 0, 3, (q) => {
        shade(x + 0.5, y + 0.4, z, 3, 1.9, 0.4);
        box(x + 0.5, y + 0.4, z + q, 3, 1.9, 1.55, "white");
        box(x + 0.4, y + 0.3, z + q + 1.55, 3.2, 2.1, 0.16, "dark");
        plane(x + 0.5, y + 2.3, z + q + 1.55, FY, (c) => {
          for (let i = 0; i < 2; i++) {
            bar(c, 24 + i * 136, 32, 112, 123, "#1452d6");
            for (let j = 0; j < 5; j++) bar(c, 24 + i * 136, 52 + j * 22, 112, 3, "#5d8bec");
          }
        });
      });
      drop(b, 1, 3, (q) => {
        crate(x + 0.5, y + 2.55, z + q);
        crate(x + 1.1, y + 2.55, z + q);
        crate(x + 0.5, y + 2.55, z + q + 0.41);
      });
    },
    fakture(x, y, z, b) {
      drop(b, 0, 3, (q) => {
        shade(x + 0.7, y + 0.6, z, 2.6, 1.7, 0.4);
        box(x + 0.7, y + 0.6, z + q, 2.6, 1.7, 1, "dark");
        const s = st.print * 1.9;
        box(x + 1.05, y + 1.25, z + q + 1, 1.9, 0.06, s, "white");
        plane(x + 1.05, y + 1.31, z + q + 1 + s, FY, (c) => {
          c.beginPath();
          c.rect(0, 0, 190, s * 100);
          c.clip();
          bar(c, 18, 18, 84, 15, "#1452d6");
          for (let i = 0; i < 4; i++) bar(c, 18, 52 + i * 21, 154 - (i % 2) * 40, 8, "#a8c0f6");
          bar(c, 102, 146, 70, 20, "#ffcf33");
        });
        box(x + 0.7, y + 1.31, z + q + 1, 2.6, 0.99, 0.16, "mid");
      });
      drop(b, 1, 3, (q) => {
        for (let i = 0; i < 5; i++) box(x + 1.1, y + 2.5, z + q + i * 0.07, 1.5, 0.75, 0.06, i % 2 ? "pale" : "white");
      });
    },
    nabavka(x, y, z, b) {
      drop(b, 0, 2, (q) => {
        box(x + 0.5, y + 1.2, z + q, 0.3, 0.3, 2, "white");
        box(x + 3.3, y + 1.2, z + q, 0.3, 0.3, 2, "white");
        box(x + 0.5, y + 1.2, z + q + 2, 3.1, 0.3, 0.55, "dark");
        plane(x + 0.5, y + 1.5, z + q + 2.55, FY, (c) => {
          c.fillStyle = "#fff";
          c.font = "700 34px Inter,sans-serif";
          c.textAlign = "center";
          c.fillText("PRIJEM", 155, 40);
        });
      });
      drop(b, 1, 2, (q) => {
        for (let i = 0; i < 3; i++) box(x + 0.9 + i * 0.8, y + 2.2, z + q, 0.7, 0.7, 0.14, "soft");
      });
    },
    zalihe(x, y, z, b) {
      let k = 0;
      const n = st.stock;
      for (let r = 0; r < 2; r++) {
        const Y = y + 0.55 + r * 1.45;
        shade(x + 0.45, Y, z, 3.2, 0.7, 0.4);
        for (let l = 0; l < 3; l++) {
          const e = out(R(b, 0.25 + l * 0.12, 0.55 + l * 0.12));
          if (!e) continue;
          ctx.globalAlpha = e;
          const Z = z + l * 0.72;
          box(x + 0.45, Y, Z, 3.2, 0.7, 0.08, "soft");
          for (let i = 0; i < 5; i++) {
            const v = cl(n - k++);
            if (v > 0) {
              ctx.globalAlpha = v * e;
              crate(x + 0.52 + i * 0.62, Y + 0.1, Z + 0.08 + (1 - v) * 0.5);
            }
          }
          ctx.globalAlpha = e;
          for (const X of [0.45, 3.57]) box(x + X, Y + 0.62, Z + 0.08, 0.08, 0.08, 0.64, "white");
          ctx.globalAlpha = 1;
        }
      }
    },
    troskovi(x, y, z, b) {
      const X = x + 0.85,
        Y = y + 0.6,
        w = 2.2,
        k = 0.46,
        fix = 290 / st.n,
        e = out(R(b, 0.2, 1));
      shade(X, Y, z, w, w, 0.9);
      let Z = z;
      const pr = z + 8.5 * k,
        o = 0.015,
        ring = (f) => {
          ctx.globalAlpha = R(b, 0.7, 1);
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = Math.max(1.5, u * 0.06);
          ctx.lineJoin = "round";
          ctx.beginPath();
          f.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q)));
          ctx.stroke();
          ctx.globalAlpha = 1;
        };
      const A = P(X - o, Y - o, pr),
        B = P(X + w + o, Y - o, pr),
        D = P(X + w + o, Y + w + o, pr),
        E = P(X - o, Y + w + o, pr);
      ring([E, A, B]);
      [
        [4.2, "mid"],
        [0.9, "soft"],
        [0.5, "pale"],
        [fix, "dark"],
      ].forEach(([v, m], i) => {
        const h = v * k * out(R(e, i * 0.2, i * 0.2 + 0.4));
        box(X, Y, Z, w, w, h, m);
        if (h * u > 15)
          plane(X, Y + w, Z + Math.min(h / 2, 0.36), FY, (c) => {
            c.fillStyle = i == 2 ? "#0f1623" : "#fff";
            c.font = "700 30px Inter,sans-serif";
            c.textBaseline = "middle";
            c.fillText(["nabavka", "dorada", "", "stalni"][i], 16, 0);
          });
        Z += h;
      });
      if (pr - Z > 0.03 && b == 1) {
        ctx.globalAlpha = 0.9;
        box(X, Y, Z, w, w, pr - Z, "gold");
        ctx.globalAlpha = 1;
        if ((pr - Z) * u > 16)
          plane(X, Y + w, (Z + pr) / 2, FY, (c) => {
            c.fillStyle = "#0f1623";
            c.font = "800 30px Inter,sans-serif";
            c.textBaseline = "middle";
            c.fillText("zarada", 16, 0);
          });
      }
      ring([B, D, E]);
      if (u > 26) {
        const l = b == 1 ? 1 : R(b, 0.7, 1);
        ctx.globalAlpha = l;
        ctx.fillStyle = "#fff";
        ctx.font = `700 ${cl(u * 0.26, 13, 20)}px Inter,sans-serif`;
        ctx.textBaseline = "middle";
        ctx.fillText("cena 8.500", B[0] + 12, B[1]);
        ctx.globalAlpha = 1;
      }
    },
    rokovi(x, y, z, b) {
      [4, 4, 4, 24, 24].forEach((v, i) => {
        const h = (0.12 + (v / 24) * 2.3) * out(R(b, 0.25 + i * 0.1, 0.55 + i * 0.1)),
          X = x + 0.28 + i * 0.75;
        shade(X, y + 0.6, z, 0.62, 1.75, 0.1);
        box(X, y + 0.6, z, 0.62, 1.75, h, i == 3 ? "gold" : "white");
        plane(X, y + 2.42, z, GR, (c) => {
          c.globalAlpha = R(b, 0.5, 0.8);
          c.fillStyle = "#0b2f86";
          c.font = "700 40px Inter,sans-serif";
          c.textAlign = "center";
          c.fillText("PUSČP"[i], 31, 40);
        });
      });
    },
  };
  const lot = (id) => {
    const [i, j, name] = LOT[id],
      x = i * 6,
      y = j * 6,
      b = st.b[id];
    ctx.save();
    ctx.setLineDash([u * 0.16, u * 0.14]);
    ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.strokeStyle = "rgba(255,255,255,.34)";
    if (id != "sajt" || b) {
      ctx.beginPath();
      [P(x, y), P(x + L0, y), P(x + L0, y + L0), P(x, y + L0)].forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q)));
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
    const h = 0.32 * out(R(b, 0, 0.3)) + (bump[id] || 0) * 0.22,
      on = hot.includes(id);
    if (b > 0) {
      ctx.globalAlpha = R(b, 0, 0.12);
      shade(x, y, 0, L0, L0, 0.28);
      box(x, y, 0, L0, L0, h, on ? "gold" : "plat");
      plane(x + 0.28, y + 3.96, h, GR, (c) => {
        c.globalAlpha = R(b, 0.15, 0.4);
        c.fillStyle = on ? "#0f1623" : "#0b2f86";
        c.font = "800 62px Inter,sans-serif";
        c.letterSpacing = "-2px";
        c.fillText(name, id == "kupci" ? 130 : 0, 0);
      });
      ctx.globalAlpha = 1;
    }
    if (b > 0 || id == "firma") IN[id](x, y, h, b);
  };
  // bridges: a link appears once both of its modules exist
  const BR = [
    ["kupci", "firma"],
    ["artikli", "firma"],
    ["firma", "isporuke"],
    ["fakture", "isporuke"],
    ["kupci", "fakture"],
    ["nabavka", "zalihe"],
    ["firma", "zalihe"],
    ["artikli", "nabavka"],
    ["troskovi", "kupci"],
    ["troskovi", "artikli"],
    ["zalihe", "rokovi"],
    ["isporuke", "rokovi"],
    ["sajt", "kupci"],
  ];
  const bridge = ([a, b], n, tt) => {
    const t = out(R(Math.min(st.b[a], st.b[b]), 0.6, 1));
    if (!t) return;
    const [i, j] = LOT[a],
      [k] = LOT[b],
      x = i * 6,
      y = j * 6,
      g = 6 - L0,
      h = k > i;
    h ? box(x + L0, y + 1.8, 0.16, g * t, 0.6, 0.1, "white") : box(x + 1.8, y + L0, 0.16, 0.6, g * t, 0.1, "white");
    if (st.life > 0)
      for (let q = 0; q < 2; q++) {
        const v = (tt * 0.42 + n * 0.37 + q * 0.5) % 1,
          f = (q ? 1 - v : v) * (g + 0.5) - 0.5,
          m = q ? "mid" : "gold";
        ctx.globalAlpha = st.life;
        h
          ? box(x + L0 + f, y + 1.87 + q * 0.26, 0.27, 0.34, 0.2, 0.07, m)
          : box(x + 1.87 + q * 0.26, y + L0 + f, 0.27, 0.2, 0.34, 0.07, m);
        ctx.globalAlpha = 1;
      }
  };
  // ── last slide: the company runs on its own. One order passes through the modules in business order.
  // [from, to, document, isMoney]
  const FLOW = [
    ["sajt", "kupci", "Upit"],
    ["kupci", "firma", "Porudžbina"],
    ["artikli", "firma", "Cena"],
    ["firma", "zalihe", "Rezervacija"],
    ["zalihe", "rokovi", "Slobodna količina"],
    ["rokovi", "firma", "Rok"],
    ["firma", "isporuke", "Nalog za isporuku"],
    ["isporuke", "fakture", "Otpremnica"],
    ["fakture", "kupci", "Faktura"],
    ["kupci", "fakture", "Uplata", 1],
    ["fakture", "troskovi", "Prihod"],
    ["artikli", "troskovi", "Nabavna cena"],
    ["zalihe", "nabavka", "Ispod minimuma"],
    ["nabavka", "zalihe", "Prijem robe"],
  ];
  const GAP = 1.05,
    FLY = 1.7,
    TOPZ = { troskovi: 3.6, firma: 3.4, zalihe: 2.3, sajt: 2.4 };
  const coin = (x, y, k, a, sp) => {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    const c = Math.cos(sp);
    ctx.scale(Math.max(0.18, Math.abs(c)), 1);
    ctx.fillStyle = "#d8950d";
    ctx.beginPath();
    ctx.arc(k * 0.14, k * 0.1, k, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#ffcf33";
    ctx.beginPath();
    ctx.arc(0, 0, k, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#0b2f86";
    ctx.font = `800 ${k * 1.45}px Inter,sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$", 0, k * 0.07);
    ctx.restore();
  };
  const CK = () => Math.max(9, u * 0.56);
  const rise = (x, y, z, age, dur = 1.8) => {
    if (age < 0 || age > dur) return;
    const v = age / dur,
      [a, b] = P(x, y, z + out(v) * 2.3);
    coin(a, b, CK() * Math.min(1, v * 7), st.life * (1 - R(v, 0.65, 1)), reduced ? 0 : age * 3.4);
  };
  const u0 = () => u;
  const person = (x, y, m, carry, w) => {
    const [a, b0] = P(x, y),
      u = u0() * 1.4,
      b = b0 - Math.abs(Math.sin(w)) * u * 0.07,
      f = ["#fff", "#c3d3fa", "#ffe08a"][m];
    ctx.fillStyle = "rgba(11,47,134,.3)";
    ctx.beginPath();
    ctx.ellipse(a + u * 0.08, b0, u * 0.3, u * 0.14, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#07246b";
    const l = Math.sin(w) * u * 0.09;
    ctx.fillRect(a - u * 0.15 + l, b - u * 0.3, u * 0.12, u * 0.3);
    ctx.fillRect(a + u * 0.03 - l, b - u * 0.3, u * 0.12, u * 0.3);
    ctx.fillStyle = f;
    ctx.beginPath();
    rr(a - u * 0.22, b - u * 0.92, u * 0.44, u * 0.68, u * 0.17);
    ctx.fill();
    ctx.fillStyle = "rgba(20,82,214,.2)";
    ctx.beginPath();
    rr(a + u * 0.04, b - u * 0.92, u * 0.18, u * 0.68, [0, u * 0.17, u * 0.17, 0]);
    ctx.fill();
    ctx.fillStyle = f;
    ctx.beginPath();
    ctx.arc(a, b - u * 1.1, u * 0.2, 0, 7);
    ctx.fill();
    if (carry) {
      ctx.fillStyle = "#f7bc22";
      ctx.fillRect(a - u * 0.3, b - u * 0.74, u * 0.42, u * 0.36);
      ctx.fillStyle = "#ffd955";
      ctx.fillRect(a - u * 0.3, b - u * 0.74, u * 0.42, u * 0.11);
    }
  };
  // customers walk to Kupci, pay, and leave carrying goods
  const PP = 2.1,
    people = (tt) => {
      const L = [];
      for (let k = Math.floor(tt / PP); k > tt / PP - 7; k--) {
        const a = tt - k * PP,
          m = ((k % 3) + 3) % 3;
        if (a < 4.6) L.push([11, mix(-9.5, 2.3, a / 4.6), m, 0, a * 9]);
        else if (a < 5.5) L.push([mix(11, 10.7, R(a, 4.6, 4.9)), 2.3, m, a > 5.2, 0]);
        else if (a < 10.1) L.push([11.65, mix(2.3, -9.5, (a - 5.5) / 4.6), m, 1, a * 9]);
      }
      L.sort((p, q) => p[0] + p[1] - q[0] - q[1]).forEach((p) => {
        ctx.globalAlpha = st.life * R(p[1], -7.6, -5.2);
        person(...p);
        ctx.globalAlpha = 1;
      });
      for (let k = Math.floor(tt / PP); k > tt / PP - 5; k--) rise(10.9, 2.3, 1.6, tt - k * PP - 4.9);
    };
  // delivery trucks arrive empty, load and leave; supplier trucks arrive full, unload and leave
  const VP = 4.6,
    vans = (tt) => {
      for (let k = Math.floor(tt / VP) - 2; k <= tt / VP; k++) {
        const a = tt - k * VP;
        if (a > 8.4) continue;
        const x = a < 3.4 ? mix(-9, 12.4, sm(a / 3.4)) : a < 5 ? 12.4 : 12.4 + ((a - 5) / 3.4) ** 1.7 * 17;
        ctx.globalAlpha = st.life * R(x, -9, -6) * (1 - R(x, 23, 28));
        truck(x, 11, 12 * R(a, 3.5, 4.8));
        ctx.globalAlpha = 1;
      }
    };
  const SP = 6.4,
    supply = (tt) => {
      for (let k = Math.floor(tt / SP) - 1; k <= tt / SP; k++) {
        const a = tt - k * SP;
        if (a > 8.6) continue;
        const x = a < 3 ? mix(-11, 4.9, out(a / 3)) : a < 5 ? 4.9 : 4.9 + ((a - 5) / 3.6) ** 1.6 * 15;
        ctx.globalAlpha = st.life * R(x, -11, -8) * (1 - R(x, 13, 18));
        truck(x, 17.1, 16 * (1 - R(a, 3.1, 4.8)));
        ctx.globalAlpha = 1;
      }
    };
  const money = (tt) => {
    for (let k = Math.floor(tt / VP) - 2; k <= tt / VP; k++)
      for (const d of [0, 0.3, 0.6]) rise(13.4 + d * 2.4, 9.2, 2, tt - k * VP - 5 - d);
    for (const d of [0, 0.9]) {
      const n = Math.floor((tt + d) / 1.8);
      rise(1.95 + ((n + (d ? 1 : 0)) % 3) * 0.35 - 0.35, 1.7, 4.1, (tt + d) % 1.8);
    }
  };
  let bump = {};
  const flows = (tt) => {
    const F = hot.length ? FLOW.filter((f) => hot.includes(f[0]) || hot.includes(f[1])) : FLOW,
      n = Math.max(F.length, 3),
      loop = n * GAP;
    bump = {};
    const L = [];
    F.forEach((f, i) => {
      const a = (((tt - i * GAP) % loop) + loop) % loop;
      if (a < FLY) L.push([f, a / FLY]);
      const c = a - FLY * 0.92;
      if (c > 0 && c < 0.5) bump[f[1]] = Math.sin((c / 0.5) * 3.14);
    });
    return L;
  };
  const pills = (L) =>
    L.forEach(([[a, b, txt, pay], v]) => {
      const A = LOT[a],
        B = LOT[b],
        p = P(A[0] * 6 + 2.1, A[1] * 6 + 2.1, TOPZ[a] || 1.8),
        q = P(B[0] * 6 + 2.1, B[1] * 6 + 2.1, TOPZ[b] || 1.8),
        at = (t) => [mix(p[0], q[0], t), mix(p[1], q[1], t) - Math.sin(t * 3.14) * u * 1.7],
        t = sm(v),
        al = st.life * Math.min(1, v * 8, (1 - v) * 8);
      ctx.globalAlpha = al;
      ctx.strokeStyle = pay ? "#ffcf33" : "#fff";
      ctx.lineWidth = Math.max(2, u * 0.08);
      ctx.lineCap = "round";
      ctx.setLineDash([1, ctx.lineWidth * 2.4]);
      ctx.beginPath();
      for (let k = 0; k <= 14; k++) ctx.lineTo(...at((t * k) / 14));
      ctx.stroke();
      ctx.setLineDash([]);
      const [x, y] = at(t),
        fs = mob ? 12 : cl(u * 0.5, 13, 16),
        ic = fs * 1.05;
      ctx.font = `700 ${fs}px Inter,sans-serif`;
      const w = ctx.measureText(txt).width + ic + fs * 1.75,
        h = fs * 1.95;
      let X = cl(x - w / 2, 4, W - w - (mob ? 30 : 50));
      ctx.fillStyle = "rgba(7,36,107,.4)";
      ctx.beginPath();
      rr(X + 2, y - h / 2 + 3, w, h, 7);
      ctx.fill();
      ctx.fillStyle = pay ? "#ffcf33" : "#fff";
      ctx.beginPath();
      rr(X, y - h / 2, w, h, 7);
      ctx.fill();
      const ix = X + fs * 0.6;
      if (pay) {
        ctx.fillStyle = "#0b2f86";
        ctx.beginPath();
        ctx.arc(ix + ic / 2, y, ic * 0.56, 0, 7);
        ctx.fill();
        ctx.fillStyle = "#ffcf33";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `800 ${fs * 0.85}px Inter,sans-serif`;
        ctx.fillText("$", ix + ic / 2, y + 1);
      } else {
        ctx.fillStyle = "#1452d6";
        ctx.fillRect(ix + 1, y - ic * 0.58, ic * 0.84, ic * 1.16);
        ctx.fillStyle = "#fff";
        for (let k = 0; k < 3; k++)
          ctx.fillRect(ix + 1 + ic * 0.17, y - ic * 0.32 + k * ic * 0.28, ic * (k == 2 ? 0.3 : 0.5), Math.max(1, ic * 0.1));
      }
      ctx.font = `700 ${fs}px Inter,sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#0f1623";
      ctx.fillText(txt, ix + ic + fs * 0.4, y + 0.5);
      ctx.globalAlpha = 1;
    });

  // ── opening chaos: notes and papers that fly into the customer and item lists
  const NOTES = [
    ["Viber, 8:12", "Može još 4 stolice?", 0.2, 0.2, 0.18, 0.2],
    ["Propušten poziv (3)", "", 0.72, 0.1, 0.5, 0.02],
    ["Mejl, Hotel Breza", "Kada stiže roba?", 0.82, 0.34, 0.74, 0.44],
    ["Javi Lipi da kasnimo", "", 0.1, 0.48, 0.2, 0.56, 1],
    ["porudzbine_NOVO_v3.xlsx", "", 0.5, 0.02, 0, 0],
    ["Gde je naša faktura?", "", 0.84, 0.6, 0.76, 0.75],
    ["Koliko imamo na stanju?", "", 0.17, 0.76, 0, 0],
  ];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const SCR = Array.from({ length: 34 }, () => ({
    a: rnd() * 6.28,
    r: 1.6 + rnd() * 3.1,
    z: rnd() ** 2 * 4.6,
    s: 0.22 + rnd() * 0.2,
    w: rnd() * 6.28,
    g: rnd() < 0.16,
    to: rnd() < 0.5,
  }));
  const papers = (g, now) => {
    if (g >= 1) return;
    const to = [P(8, 2.2, 1), P(2.1, 8.1, 1)];
    SCR.forEach((s, i) => {
      const t = sm(R(g, (i / 34) * 0.4, 0.6 + (i / 34) * 0.4));
      if (t >= 1) return;
      const a = s.a + now * 0.00012 * (1 + s.z * 0.2),
        p = P(8 + Math.cos(a) * s.r, 8 + Math.sin(a) * s.r, s.z + Math.sin(now * 0.001 + s.w) * 0.12),
        q = to[+s.to];
      const x = mix(p[0], q[0], t),
        y = mix(p[1], q[1], t) - Math.sin(t * 3.14) * u * 1.6,
        k = s.s * u * (1 - t * 0.5);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.w + now * 0.0002 + t * 4);
      ctx.transform(1, 0.2, -0.5, 0.7, 0, 0);
      ctx.fillStyle = s.g ? "#ffcf33" : i % 3 ? "#fff" : "#c3d3fa";
      ctx.fillRect(-k, -k * 1.3, k * 2, k * 2.6);
      ctx.fillStyle = "#8fb0f5";
      for (let l = 0; l < 3; l++) ctx.fillRect(-k * 0.7, -k * 0.8 + l * k * 0.6, k * (1.4 - l * 0.3), k * 0.16);
      ctx.restore();
    });
    const fs = mob ? 12 : cl(u * 0.22, 13, 17);
    NOTES.forEach((n, i) => {
      const fx = mob ? n[4] : n[2],
        fy = mob ? n[5] : n[3];
      if (mob && (!fx || (reg.h < 170 && i > 2))) return;
      const t = sm(R(g, i * 0.05, 0.6 + i * 0.05));
      if (t >= 1) return;
      const q = to[i % 2];
      const x = mix(reg.x + fx * reg.w, q[0], t),
        y = mix(reg.y + fy * reg.h + fs * 2 + (reduced ? 0 : Math.sin(now * 0.0011 + i * 1.7) * 5), q[1], t);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i % 2 ? -1 : 1) * (0.03 + (i % 3) * 0.018) * (1 + t * 6));
      ctx.scale(1 - t * 0.85, 1 - t * 0.85);
      ctx.font = `600 ${fs}px Inter,sans-serif`;
      let w = ctx.measureText(n[0]).width;
      if (n[1]) {
        ctx.font = `400 ${fs}px Inter,sans-serif`;
        w = Math.max(w, ctx.measureText(n[1]).width);
      }
      const p = fs * 0.75,
        h = fs * (n[1] ? 2.6 : 1.25) + p * 1.3;
      w += p * 2;
      ctx.fillStyle = "rgba(11,47,134,.28)";
      ctx.beginPath();
      rr(-w / 2 + 4, -h / 2 + 6, w, h, n[6] ? 2 : 10);
      ctx.fill();
      ctx.fillStyle = n[6] ? "#ffcf33" : "#fff";
      ctx.beginPath();
      rr(-w / 2, -h / 2, w, h, n[6] ? 2 : 10);
      ctx.fill();
      ctx.fillStyle = "#0f1623";
      ctx.textBaseline = "top";
      ctx.font = `600 ${fs}px Inter,sans-serif`;
      ctx.fillText(n[0], -w / 2 + p, -h / 2 + p * 0.72);
      if (n[1]) {
        ctx.font = `400 ${fs}px Inter,sans-serif`;
        ctx.fillText(n[1], -w / 2 + p, -h / 2 + p * 0.72 + fs * 1.35);
      }
      ctx.restore();
    });
  };

  // ── camera per step: [x, y, z, visible width, visible height] in grid steps
  const CAM = [
    [8, 8, 1.3, 13, 9.5],
    [5.2, 5.2, 0.7, 17, 11],
    [8.2, 8.2, 1.5, 9.5, 8.5],
    [15.2, 6.2, 0.6, 14, 13],
    [5.4, 14.6, 0.6, 15, 12],
    [2.1, 2.1, 2.5, 8.5, 8.4],
    [13.6, 13.6, 0.9, 10, 8.5],
    [5.8, 5.4, 0.2, 30.5, 24],
  ];
  const draw = (T, now, clock) => {
    const lv = T.t > 0.88 && T.i < CAM.length - 1,
      i = T.i + (lv ? 1 : 0),
      m = lv ? sm(R(T.t, 0.88, 1) * 0.25) : i ? sm(0.25 + 0.75 * R(T.t, 0, 0.32)) : 1,
      a = CAM[Math.max(0, i - 1)],
      b = CAM[i],
      sz = (c) => Math.min(reg.w / c[3], reg.h / c[4]);
    const k = a.map((v, q) => mix(v, b[q], m));
    u = 1 / mix(1 / sz(a), 1 / sz(b), m);
    ox = 0;
    oy = 0;
    const [fx, fy] = P(k[0], k[1], k[2]);
    ox = reg.x + reg.w / 2 - fx;
    oy = reg.y + reg.h / 2 - fy;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const tt = clock / 1000 + 20,
      alive = st.life > 0,
      F = alive ? flows(tt) : ((bump = {}), []);
    if (alive) {
      st.print = mix(st.print, out(R((tt / VP) % 1, 0.1, 0.45)), st.life);
      st.stock = mix(st.stock, 24 + 5 * Math.sin((tt * 6.283) / SP), st.life);
    }
    BR.forEach((b, n) => bridge(b, n, tt));
    for (const id of ["sajt", "troskovi", "kupci", "artikli"]) lot(id);
    if (alive) people(tt);
    lot("fakture");
    lot("firma");
    lot("isporuke");
    if (st.b.isporuke > 0.5 && st.van < 1) {
      ctx.globalAlpha = R(st.b.isporuke, 0.5, 0.8);
      truck(12.2 + st.van * st.van * 16, 11.0, 12);
      ctx.globalAlpha = 1;
    }
    if (alive) vans(tt);
    for (const id of ["nabavka", "zalihe", "rokovi"]) lot(id);
    if (st.truck > 0 && st.life < 1) {
      ctx.globalAlpha = 1 - st.life;
      truck(mix(-9, 4.9, out(st.truck)), 17.1, 16);
      ctx.globalAlpha = 1;
    }
    if (alive) {
      supply(tt);
      money(tt);
      pills(F);
    }
    papers(st.g, now);
  };

  // ── state from scroll. The stage height in softver.css is (sum of DUR + 1) × 100svh — keep them in step.
  const SUM = DUR.reduce((a, b) => a + b);
  const START = DUR.map((_, i) => DUR.slice(0, i).reduce((a, b) => a + b, 0) / SUM);
  const deck = q("deck"),
    beats = qa("beat"),
    dup = qa("dup"),
    clean = qa("clean"),
    dayBars = qa("day"),
    dayNums = qa("dayn"),
    rowsOrder = qa("r2"),
    rowsInv = qa("r3"),
    stk = qa("stk");
  const rail = q("rail"),
    thumb = q("thumb"),
    tlab = q("label"),
    trag = q("fill"),
    touch = matchMedia("(hover: none)").matches;
  const show = (els, t) =>
    els.forEach((e, i) => {
      const v = R(t, i / els.length, (i + 1) / els.length);
      e.style.opacity = 0.22 + v * 0.78;
    });
  const where = (p) => {
    let i = DUR.length - 1;
    while (i && p < START[i]) i--;
    return { i, t: cl(((p - START[i]) * SUM) / DUR[i]) };
  };
  const state = (p) => {
    const T = where(p),
      L = (k) => (k < T.i ? 1 : k > T.i ? 0 : T.t);
    const [, l1, l2, l3, l4, l5, l6, l7] = DUR.map((_, k) => L(k));
    st = {
      g: R(l1, 0, 0.5),
      van: R(l3, 0.45, 0.85),
      print: out(R(l3, 0.6, 0.85)),
      life: R(l7, 0, 0.05),
      stock: mix(mix(22, 10, R(l4, 0.36, 0.54)), 30, R(l7, 0, 0.12)),
      truck: R(l4, 0.62, 0.9),
      n: mix(60, 200, sm(R(l5, 0.46, 0.86))),
      floors: 1 + sm(R(l2, 0.1, 0.5)) + sm(R(l4, 0, 0.4)) + sm(R(l6, 0, 0.4)),
      b: {
        kupci: R(l1, 0.22, 0.66),
        artikli: R(l1, 0.3, 0.74),
        firma: R(l2, 0.08, 0.5),
        isporuke: R(l3, 0.06, 0.4),
        fakture: R(l3, 0.36, 0.66),
        zalihe: R(l4, 0.04, 0.36),
        nabavka: R(l4, 0.5, 0.74),
        troskovi: R(l5, 0.08, 0.42),
        rokovi: R(l6, 0.08, 0.5),
        sajt: R(l7, 0, 0.22),
      },
    };
    return T;
  };
  // Page copy, cards and the scroll bar. Runs only when the scroll position changed.
  const ui = (p, T) => {
    const near = (k) => Math.abs(T.i - k) < 2;
    const L = (k) => (k < T.i ? 1 : k > T.i ? 0 : T.t);
    const [, l1, l2, l3, l4, l5, l6] = DUR.map((_, k) => L(k));
    const D = deck.clientHeight * (mob ? 1 : 0.8),
      pass = (i) => (i < 1 ? 1 : i >= beats.length ? 0 : sm(R(L(i - 1), 0.88, 1) * 0.5 + R(L(i), 0, 0.14) * 0.5));
    beats.forEach((e, i) => {
      const a = pass(i),
        z = pass(i + 1),
        dy = (1 - a - z) * D + (i < beats.length - 1 ? (0.5 - L(i)) * (mob ? 6 : 44) : 0);
      e.style.opacity = a > 0.002 && z < 0.998 ? 1 : 0;
      e.classList.toggle("swp-on", a > 0.5 && z < 0.5);
      e.style.setProperty("--y", dy.toFixed(1) + "px");
    });

    pin.classList.toggle("swp-idle", p < 0.004);
    if (T.i == CAPS.length - 1 && T.t > 0.3) onEnd?.();
    const rh = rail.clientHeight,
      th = thumb.offsetHeight,
      ty = p * (rh - th);
    thumb.style.top = ty + "px";
    trag.style.height = ty + th / 2 + "px";
    const nt = p < 0.004 ? (touch ? "Prevucite" : "Skrolujte") : CAPS[T.i];
    if (tlab.textContent != nt) tlab.textContent = nt;
    rail.setAttribute("aria-valuenow", Math.round(p * 100));
    rail.setAttribute("aria-valuetext", CAPS[T.i]);
    if (near(1)) {
      const m = sm(R(l1, 0.38, 0.72));
      dup.forEach((e) => {
        e.style.height = (1 - m) * (mob ? 21 : 24) + "px";
        e.style.opacity = 1 - m;
        e.style.textDecoration = m > 0.05 ? "line-through" : "";
      });
      clean.forEach((e) => {
        e.style.opacity = R(m, 0.5, 1);
        e.style.height = m < 1 ? mix(0, mob ? 66 : 78, m) + "px" : "auto";
      });
    }
    if (near(2)) show(rowsOrder, R(l2, 0.22, 0.62));
    if (near(3)) {
      q("isp").textContent = l3 < 0.45 ? "Priprema se" : l3 < 0.66 ? "Na putu" : "Isporučeno";
      show(rowsInv, R(l3, 0.6, 0.84));
    }
    if (near(4)) {
      const s = Math.round(mix(22, 10, R(l4, 0.36, 0.54)));
      q("sta").textContent = s;
      q("stb").style.width = (s / 30) * 100 + "%";
      q("nab").style.opacity = 0.22 + 0.78 * R(l4, 0.54, 0.64);
    }
    if (near(5)) {
      const n = Math.round(mix(60, 200, sm(R(l5, 0.46, 0.86))) / 5) * 5,
        f = 290000 / n,
        c = 5600 + f,
        w = 10500;
      q("kol").textContent = n;
      q("sti").textContent = num(f);
      q("uku").textContent = num(c);
      [4200, 900, 500, f].forEach((v, i) => (stk[i].style.width = (v / w) * 100 + "%"));
      q("rez").textContent =
        Math.abs(8500 - c) < 1 ? "Na nuli" : (c > 8500 ? "Gubitak " : "Zarada ") + num(Math.abs(8500 - c)) + " RSD";
    }
    if (near(6)) {
      FREE.forEach((v, i) => {
        const t = out(R(l6, 0.25 + i * 0.07, 0.45 + i * 0.07));
        dayBars[i].style.height = (v / 24) * (mob ? 38 : 60) * t + "px";
        dayBars[i].style.background = i == 3 && l6 > 0.66 ? "#ffcf33" : "";
        dayNums[i].style.opacity = t;
      });
      q("rok").textContent = l6 > 0.66 ? "12 stolica u četvrtak" : "…";
    }
  };

  // ── one loop, and only while the scene is on screen
  let cur = -1,
    vis = true,
    last = null,
    dirty = true,
    raf = 0;
  const size = () => {
    W = pin.clientWidth;
    H = pin.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    mob = matchMedia("(max-width: 860px)").matches;
    const wh = deck.offsetTop - 42;
    reg = mob ? { x: 6, y: 76, w: W - 32, h: wh - 26 } : { x: W * 0.42, y: 92, w: W * 0.545, h: H - 140 };
    dirty = true;
  };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (vis) {
      const r = stage.getBoundingClientRect(),
        p = cl(-r.top / (r.height - H));
      cur = cur < 0 || reduced || Math.abs(p - cur) > 0.2 ? p : Math.abs(p - cur) < 0.00004 ? p : mix(cur, p, 0.16);
      const moved = dirty || cur !== last,
        amb = st.life > 0 || (!reduced && cur < START[1] + 0.07);
      if (moved || amb) {
        const T = state(cur);
        if (moved) ui(cur, T);
        draw(T, reduced ? 0 : now, now);
        last = cur;
        dirty = false;
      }
    }
  };
  let tw = 0;
  const stop = () => {
    tw++;
  };
  for (const e of ["wheel", "touchstart", "keydown"]) addEventListener(e, stop, { passive: true, capture: true, signal });
  const top0 = () => stage.getBoundingClientRect().top + scrollY;
  const go = (i) => {
    const y1 = top0() + (START[i] + (DUR[i] / SUM) * (i ? 0.8 : 0)) * (stage.offsetHeight - H),
      y0 = scrollY,
      id = ++tw,
      far = Math.abs(y1 - y0) > H * 2.2;
    if (far || reduced) return scrollTo(0, y1);
    let t0;
    const step = (n) => {
      if (id != tw) return;
      t0 ??= n;
      const t = cl((n - t0) / 2200);
      scrollTo(0, mix(y0, y1, sm(t)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const put = (e) => {
    const b = rail.getBoundingClientRect(),
      th = thumb.offsetHeight,
      v = cl((e.clientY - b.top - grab) / (b.height - th));
    scrollTo(0, top0() + v * (stage.offsetHeight - H));
  };
  let grab = 0;
  rail.addEventListener(
    "pointerdown",
    (e) => {
      stop();
      const t = thumb.getBoundingClientRect(),
        y = e.clientY - t.top;
      grab = y >= 0 && y <= t.height ? y : t.height / 2;
      rail.setPointerCapture(e.pointerId);
      pin.classList.add("swp-drag");
      put(e);
    },
    { signal },
  );
  rail.addEventListener(
    "pointermove",
    (e) => {
      if (rail.hasPointerCapture(e.pointerId)) put(e);
    },
    { signal },
  );
  for (const n of ["pointerup", "pointercancel"]) rail.addEventListener(n, () => pin.classList.remove("swp-drag"), { signal });
  rail.addEventListener(
    "keydown",
    (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key],
        i = where(cur).i;
      if (d || e.key == "Home" || e.key == "End") {
        e.preventDefault();
        go(d ? cl(i + d, 0, CAPS.length - 1) : e.key == "Home" ? 0 : CAPS.length - 1);
      }
    },
    { signal },
  );
  beats.forEach((b, i) =>
    b.addEventListener(
      "focusin",
      () => {
        if (!b.classList.contains("swp-on")) go(i);
      },
      { signal },
    ),
  );
  const ro = new ResizeObserver(size);
  ro.observe(pin);
  size();
  const io = new IntersectionObserver((e) => {
    vis = e[e.length - 1].isIntersecting;
  });
  io.observe(stage);
  document.fonts?.ready.then(() => {
    dirty = true;
  });
  raf = requestAnimationFrame(frame);

  return {
    // Highlight lots and keep only the documents that touch them.
    setHot(ids) {
      hot = ids;
      dirty = true;
    },
    destroy() {
      cancelAnimationFrame(raf);
      tw++;
      ac.abort();
      ro.disconnect();
      io.disconnect();
    },
  };
}
