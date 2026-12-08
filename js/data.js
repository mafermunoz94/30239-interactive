// data.js — settings, data loading, lookups and colors.
import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

// general dimension parameters
export const width = 900;
export const height = 650;
export const pad = 20;
export const radius = 1.2;
export const hoverScale = 1.3; // how much a point grows on hover

export const PAGE = 10; // tesis listed per "Show more" in the tag list
export const SHOW_LINES = true; // set to false to keep only the neighbor dots

// language: UI strings and the data folder come from i18n.js (loaded before this module)
export const { t: tr, dataDir } = window.I18N; // `tr`, since `t` is used for topics below

// load data, in the chosen language
const topics = await d3.json(`${dataDir}/temas.json`);
export const tesis = await d3.json(`${dataDir}/tesis.json`);


// landmark tesis: hand-picked starting points, each with a plain-language hook;
// `featured` ones are also offered in the welcome popup
const landmarkData = await d3.json(`${dataDir}/destacadas.json`);

export const topicByCluster = new Map(topics.map(t => [t.cluster, t]));
tesis.forEach(d => { d.tema = topicByCluster.get(d.cluster); });

// color definition, keyed by the Spanish category name. English data is mapped to it
// through CATEGORY_ES, so both languages get the same colors and ordering
const COLOR_PER_CATEGORY = {
    "Derechos humanos": "#e15759",
    "Penal": "#4e79a7",
    "Civil": "#f28e2b",
    "Laboral": "#59a14f",
    "Fiscal": "#edc948",
    "Financiero": "#b07aa1",
    "Ambiental": "#76b7b2",
    "Especializado": "#ff9da7",
    "Gobierno y electoral": "#9c755f",
    "Procesal": "#7b8494",
    "Sin tema": "#dde0e5",
};

const CATEGORY_ES = {
    "Human Rights": "Derechos humanos",
    "Criminal": "Penal",
    "Civil": "Civil",
    "Labor": "Laboral",
    "Tax": "Fiscal",
    "Financial": "Financiero",
    "Environmental": "Ambiental",
    "Specialized": "Especializado",
    "Government and Electoral": "Gobierno y electoral",
    "Procedural": "Procesal",
    "No topic": "Sin tema",
};

// Create category key using Spanish as main reference point 
const catKey = name => CATEGORY_ES[name] ?? name;

// Additional check for a category with no color (either a typo or new category)
for (const c of new Set(topics.map(t => t.category)))
    if (!(catKey(c) in COLOR_PER_CATEGORY)) console.warn(`No color for category "${c}"`);

export const color = d => COLOR_PER_CATEGORY[catKey(d.tema.category)] ?? "#dde0e5";

// one shade per tag within each category, all in the category's hue.
// Shades are assigned by map position, not size: each tag takes the free spot on the
// ramp farthest from its nearest already-colored neighbors, so adjacent tags contrast more in the map
export const TAG_COLOR = new Map();

// median position of each tag (cluster) in UMAP coordinates: used to shade tags,
// order a tag's tesis list and place the tag label on the map
export const tagCenterUmap = new Map(d3.rollups(tesis,
    v => [d3.median(v, p => p.umap_x), d3.median(v, p => p.umap_y)],
    p => p.cluster));

// For each category and their color, put the biggest tags first for later shading 
for (const [cat, base] of Object.entries(COLOR_PER_CATEGORY)) {
    const tags = topics.filter(t => catKey(t.category) === cat && tagCenterUmap.has(t.cluster))
        .sort((a, b) => d3.descending(a.size, b.size));
    // if there are no tags, skip it 
    if (tags.length === 0) continue;

    // if there is only one tag, the color will be the category color 
    if (tags.length === 1) {
        TAG_COLOR.set(tags[0].cluster, base);
        continue;
    }

    // now the case for categories with more than one cluster
    // same hue for every tag: from deep/saturated to pale; saturation and lightness vary together
    const h = d3.hsl(base);
    const shade = d3.interpolateHsl(
        d3.hsl(h.h, Math.min(1, h.s * 1.4), h.l * 0.7),
        d3.hsl(h.h, h.s * 0.5, Math.min(0.72, h.l * 1.4)) // capped so the palest shade stays visible
    );

    const dist = (a, b) => {
        const [ax, ay] = tagCenterUmap.get(a.cluster);
        const [bx, by] = tagCenterUmap.get(b.cluster);
        return Math.hypot(ax - bx, ay - by);
    };
    const free = d3.range(tags.length).map(i => i / (tags.length - 1));
    const pos = new Map();
    for (const t of tags) { // biggest first, so it gets the first pick
        const nearest = tags.filter(o => o !== t)
            .sort((a, b) => dist(t, a) - dist(t, b))
            .slice(0, 3)
            .filter(o => pos.has(o));
        let best = free[0], bestScore = -1;
        for (const p of free) {
            const score = nearest.length ? d3.min(nearest, o => Math.abs(p - pos.get(o))) : 0;
            if (score > bestScore) { best = p; bestScore = score; }
        }
        pos.set(t, best);
        free.splice(free.indexOf(best), 1);
        TAG_COLOR.set(t.cluster, shade(best));
    }
}
export const tagColor = d => TAG_COLOR.get(d.cluster) ?? color(d);

// Define level of opacity for those that don't have a topic or procedural category 
export const opacity = d =>
    catKey(d.tema.category) === "Sin tema" ? 0.35 :
        catKey(d.tema.category) === "Procesal" ? 0.55 : 0.8;

export const GRAY = "#dde0e5";
export const fmt = d3.format(",");

// topics data: one row per main category, and per tag of a category (in its shade)

const categoryCounts = d3.rollups(tesis, v => v.length, d => d.tema.category)
    .sort((a, b) => d3.descending(a[1], b[1]));

// substantive topics by size, then the non-substantive ones: Procesal, then Sin tema
const LAST_CATEGORIES = ["Procesal", "Sin tema"];
export const categoryRows = categoryCounts.filter(([c]) => !LAST_CATEGORIES.includes(catKey(c)))
    .concat(LAST_CATEGORIES.map(c => categoryCounts.find(([k]) => catKey(k) === c)).filter(Boolean))
    .map(([c, n]) => ({ key: c, label: c, count: n, fill: COLOR_PER_CATEGORY[catKey(c)] ?? GRAY }));

export const tagRows = cat =>
    d3.rollups(tesis.filter(d => d.tema.category === cat), v => v.length, d => d.cluster)
        .sort((a, b) => d3.descending(a[1], b[1]))
        .map(([cl, n]) => ({ key: cl, label: topicByCluster.get(cl).tag, count: n, fill: TAG_COLOR.get(cl) }));

export const categoryPoints = cat => tesis.filter(p => p.tema.category === cat);
export const tagPoints = cl => tesis.filter(p => p.cluster === cl);

// similar tesis: each tesis carries its 10 nearest neighbors as [tesis_id, similarity]
export const byId = new Map(tesis.map(d => [d.tesis_id, d]));
export const neighbors = d => d.neighbors.map(([id, score]) => ({ d: byId.get(id), score }));

// landmarks: the destacadas.json entries joined to their tesis
export const landmarks = landmarkData
    .map(s => ({ ...s, d: byId.get(Number(s.tesis_id)) }))
    .filter(s => s.d); // skip any id not in tesis.json
export const landmarkOf = new Map(landmarks.map(s => [s.d, s]));
