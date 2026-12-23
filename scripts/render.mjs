// Draws the profile images. No dependencies.
//   node scripts/render.mjs banner   -> assets/banner.svg (run by hand after a text change)
//   node scripts/render.mjs panel    -> dist/languages.svg, and gives dist/snake.svg the same background
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const LOGIN = "JingKritsada";
const NAME = "JING KRITSADA";
const ROLE = ["Full-stack developer: web, iOS and AI agents", "Computer engineering (CEDT), Chulalongkorn University"];

const C = { bg: "#16130f", line: "#3a3226", text: "#efe6d6", muted: "#b3a58d", accent: "#ffb000" };
const CELLS = ["#2a241b", "#94630a", "#cc8500", "#ffb000"];
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', monospace";

const GLYPHS = {
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  N: ["10001", "11001", "10101", "10101", "10011", "10001", "10001"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  " ": Array(7).fill("00000"),
};

const frame = (w, h, title, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}">
<title>${title}</title>
<style>text{font-family:${MONO};font-size:19px;fill:${C.text};white-space:pre}.p{fill:${C.accent}}.m{fill:${C.muted}}${css}</style>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${C.bg}" stroke="${C.line}"/>
${body}
</svg>
`;

const prompt = (y, command, cls = "") =>
  `<text x="36" y="${y}" class="p">$</text><text x="60" y="${y}" class="${cls}">${command}</text>`;

function banner() {
  const pitch = 10.5, x0 = 36, y0 = 72;
  const cols = [...NAME].flatMap((ch) => [0, 1, 2, 3, 4, 5].map((c) => GLYPHS[ch].map((row) => row[c] === "1"))).slice(0, -1);
  const cell = (c, r, fill) =>
    `<rect x="${(x0 + c * pitch).toFixed(1)}" y="${(y0 + r * pitch).toFixed(1)}" width="8.5" height="8.5" rx="1.8" fill="${fill}"/>`;
  const grid = cols.map((col, c) => col.map((_, r) => cell(c, r, CELLS[0])).join("")).join("");
  const lit = cols
    .map((col, c) => {
      const cells = col.map((on, r) => (on ? cell(c, r, CELLS[(c * 7 + r * 5) % 11 === 0 ? 2 : 3]) : "")).join("");
      return cells && `<g class="c" style="animation-delay:${(0.9 + c * 0.02).toFixed(2)}s">${cells}</g>`;
    })
    .join("");
  const css =
    ".c,.o{animation:show .25s ease-out both}.t{animation:type .6s steps(12) both}.t2{animation-delay:2.7s}.o{animation-delay:3.4s}.k{animation:blink 1.1s steps(1) infinite}" +
    "@keyframes show{from{opacity:0}}@keyframes type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@keyframes blink{50%{opacity:0}}" +
    "@media (prefers-reduced-motion:reduce){*{animation:none!important}}";
  const body = [
    prompt(44, "whoami", "t"),
    grid,
    lit,
    prompt(188, "cat role.txt", "t t2"),
    ...ROLE.map((line, i) => `<text x="36" y="${220 + i * 29}" class="o${i ? " m" : ""}">${line}</text>`),
    `<text x="36" y="283" class="p">$</text><rect class="k" x="60" y="267" width="11" height="20" fill="${C.accent}"/>`,
  ].join("\n");
  writeFileSync("assets/banner.svg", frame(880, 306, `${NAME}. ${ROLE.join(". ")}`, css, body));
}

async function panel() {
  const query = `query($login:String!){user(login:$login){
    contributionsCollection{contributionCalendar{totalContributions}}
    repositories(first:100,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false){nodes{languages(first:20){edges{size node{name}}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  });
  const { data, errors } = await res.json();
  if (!data?.user) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(errors)}`);

  const bytes = new Map();
  for (const repo of data.user.repositories.nodes)
    for (const { size, node } of repo.languages.edges) bytes.set(node.name, (bytes.get(node.name) ?? 0) + size);
  const total = [...bytes.values()].reduce((a, b) => a + b, 0);
  const top = [...bytes].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const x = 190, scale = 560 / top[0][1];
  const rows = top.map(([name, size], i) => {
    const y = 88 + i * 32, w = Math.max(4, size * scale);
    return `<text x="36" y="${y}">${name}</text><rect x="${x}" y="${y - 13}" width="${w.toFixed(1)}" height="14" rx="3" fill="${C.accent}"/>` +
      `<text x="${(x + w + 12).toFixed(1)}" y="${y}" class="m">${Math.round((size / total) * 100)}%</text>`;
  });
  const count = data.user.contributionsCollection.contributionCalendar.totalContributions;
  const body = [
    prompt(44, "languages --public-repos --top 5"),
    ...rows,
    `<text x="36" y="262" class="m"><tspan fill="${C.text}">${count}</tspan> contributions in the last 12 months, private work included</text>`,
  ].join("\n");
  mkdirSync("dist", { recursive: true });
  writeFileSync("dist/languages.svg", frame(880, 290, `Top languages: ${top.map(([n, s]) => `${n} ${Math.round((s / total) * 100)}%`).join(", ")}`, "", body));

  if (existsSync("dist/snake.svg")) {
    const snake = readFileSync("dist/snake.svg", "utf8");
    const [, vx, vy, vw, vh] = snake.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).map(Number);
    const back = `<rect x="${vx + 0.5}" y="${vy + 0.5}" width="${vw - 1}" height="${vh - 1}" rx="10" fill="${C.bg}" stroke="${C.line}"/>`;
    writeFileSync("dist/snake.svg", snake.replace("</style>", `</style>${back}`));
  }
}

await { banner, panel }[process.argv[2]]();
