import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

// general dimension parameters
const width = 900;
const height = 650;
const pad = 20;
const radius = 1.2;
const hoverScale = 1.3; // how much a point grows on hover

let zoomK = 1; // current zoom scale
const pointR = () => radius / Math.sqrt(zoomK); // point radius at the current zoom

// load data
const temas = await d3.json("data/json_input/temas.json");
const tesis = await d3.json("data/json_input/tesis.json");

const temaPorCluster = new Map(temas.map(t => [t.cluster, t]));
tesis.forEach(d => { d.tema = temaPorCluster.get(d.cluster); });

// dimensions given structure of the data 
const [x0, x1] = d3.extent(tesis, d => d.umap_x);
const [y0, y1] = d3.extent(tesis, d => d.umap_y);
const k = Math.min((width - 2 * pad) / (x1 - x0), (height - 2 * pad) / (y1 -
    y0));
const x = d3.scaleLinear().domain([x0, x1]).range([pad, pad + k * (x1 -
    x0)]);
const y = d3.scaleLinear().domain([y0, y1]).range([pad + k * (y1 - y0),
    pad]);

// color definition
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

const color = d => COLOR_PER_CATEGORY[d.tema.category] ?? "#dde0e5";

// one shade per tag within each category, all in the category's hue (deep → pale).
// Shades are assigned by map position, not size: each tag takes the free spot on the
// ramp farthest from its nearest already-coloured neighbors, so adjacent tags contrast
const TAG_COLOR = new Map();
const centroUmap = new Map(d3.rollups(tesis,
    v => [d3.median(v, p => p.umap_x), d3.median(v, p => p.umap_y)],
    p => p.cluster));

for (const [cat, base] of Object.entries(COLOR_PER_CATEGORY)) {
    const tags = temas.filter(t => t.category === cat && centroUmap.has(t.cluster))
        .sort((a, b) => d3.descending(a.size, b.size));
    if (tags.length === 0) continue;
    if (tags.length === 1) {
        TAG_COLOR.set(tags[0].cluster, base);
        continue;
    }

    // same hue for every tag: from deep/saturated to pale; saturation and lightness vary together
    const h = d3.hsl(base);
    const shade = d3.interpolateHsl(
        d3.hsl(h.h, Math.min(1, h.s * 1.4), h.l * 0.7),
        d3.hsl(h.h, h.s * 0.5, Math.min(0.72, h.l * 1.4)) // capped so the palest shade stays visible
    );

    const dist = (a, b) => {
        const [ax, ay] = centroUmap.get(a.cluster);
        const [bx, by] = centroUmap.get(b.cluster);
        return Math.hypot(ax - bx, ay - by);
    };
    const libres = d3.range(tags.length).map(i => i / (tags.length - 1));
    const pos = new Map();
    for (const t of tags) { // biggest first, so it gets the first pick
        const cercanos = tags.filter(o => o !== t)
            .sort((a, b) => dist(t, a) - dist(t, b))
            .slice(0, 3)
            .filter(o => pos.has(o));
        let best = libres[0], bestScore = -1;
        for (const p of libres) {
            const score = cercanos.length ? d3.min(cercanos, o => Math.abs(p - pos.get(o))) : 0;
            if (score > bestScore) { best = p; bestScore = score; }
        }
        pos.set(t, best);
        libres.splice(libres.indexOf(best), 1);
        TAG_COLOR.set(t.cluster, shade(best));
    }
}
const tagColor = d => TAG_COLOR.get(d.cluster) ?? color(d);

const opacity = d =>
    d.tema.category === "Sin tema" ? 0.35 :
        d.tema.category === "Procesal" ? 0.55 : 0.8;

// create svg container 
let svg = d3.select("#map")
    .append("svg")
    .attr("width", "100%")
    .attr("viewBox", [0, 0, width, height]);

const ordenados = d3.sort(tesis, d => (d.cluster === -1 ? 0 : 1));

// zoom into points
const capa = svg.append("g");

const mapa = document.querySelector("#map");
const tooltip = d3.select("#tooltip");


const points = capa.append("g")
    .selectAll("circle")
    .data(ordenados)
    .join("circle")
    .attr("cx", d => x(d.umap_x))
    .attr("cy", d => y(d.umap_y))
    .attr("r", radius)
    .attr("fill", color)
    .attr("fill-opacity", opacity)
    .on("mouseenter", (event, d) => {
        tooltip.attr("hidden", null)
            .style("--cat", tagColor(d))
            .html(`<strong>${d.rubro}</strong><span class="tt-meta">${d.tema.category} · ${d.tema.tag} · ${d.epoca} · ${d.anio}</span>`);
        //   .html(`< strong > ${ d.tema.category }</strong > <br>${d.tema.tag} · ${d.epoca} · ${d.anio}`);
        d3.select(event.currentTarget).attr("r", pointR() * hoverScale);
    })
    .on("mousemove", (event) => {
        const [mx, my] = d3.pointer(event, mapa);
        const izquierda = mx > mapa.clientWidth - 260;
        tooltip.style("left", `${izquierda ? mx - 252 : mx + 12}px`)
            .style("top", `${my + 12}px`);
    })
    .on("mouseleave", (event) => {
        tooltip.attr("hidden", true);
        d3.select(event.currentTarget).attr("r", pointR());
    });

// topics data: one row per main category, and per tag of a category (in its shade)
const GRIS = "#dde0e5";
const fmt = d3.format(",");

const conteo = d3.rollups(tesis, v => v.length, d => d.tema.category)
    .sort((a, b) => d3.descending(a[1], b[1]));
// substantive topics by size, then the non-substantive ones: Procesal, then Sin tema
const AL_FINAL = ["Procesal", "Sin tema"];
const filasCategorias = conteo.filter(([c]) => !AL_FINAL.includes(c))
    .concat(AL_FINAL.map(c => conteo.find(([k]) => k === c)).filter(Boolean))
    .map(([c, n]) => ({ key: c, label: c, count: n, fill: COLOR_PER_CATEGORY[c] ?? GRIS }));

const filasTags = cat =>
    d3.rollups(tesis.filter(d => d.tema.category === cat), v => v.length, d => d.cluster)
        .sort((a, b) => d3.descending(a[1], b[1]))
        .map(([cl, n]) => ({ key: cl, label: temaPorCluster.get(cl).tag, count: n, fill: TAG_COLOR.get(cl) }));

// single-select state: one category, then optionally one of its tags
let currentCat = null; // category opened from a tesis or the topics aside, or null
let lockedTag = null;  // tag cluster clicked in the aside while a category is open, or null

const maxCat = d3.max(filasCategorias, r => r.count);

// one row: swatch · name · count (· chevron), with a thin share bar under the name
function topicRow(sel, maxCount, chevron) {
    sel.style("--fill", r => r.fill)
        .attr("title", r => `${r.label}: ${fmt(r.count)} tesis`);
    sel.append("span").attr("class", "swatch").style("background", r => r.fill);
    sel.append("span").attr("class", "topic-label").text(r => r.label);
    sel.append("span").attr("class", "topic-count").text(r => fmt(r.count));
    sel.append("span").attr("class", "chevron").text(chevron);
    sel.append("span").attr("class", "topic-share")
        .append("span").style("width", r => `${(100 * r.count) / maxCount}%`);
}

// topics aside: one row per category; the open category drops down its tags.
// Hover previews on the map; clicks are handled by clickCategory / clickTag
function renderTopics() {
    const aside = d3.select("#topics").html("");
    const head = aside.append("div").attr("class", "topics-head");
    head.append("span").text("Topics");
    head.append("span").attr("class", "topics-total").text(`${fmt(tesis.length)} tesis`);

    const cats = aside.append("ul").attr("class", "topics-list")
        .selectAll("li")
        .data(filasCategorias)
        .join("li")
        .attr("class", "topic-cat")
        .style("--open", r => r.fill)
        .classed("is-open", r => r.key === currentCat);

    cats.append("div").attr("class", "topic-row cat-row")
        .each(function (r) {
            const conTags = filasTags(r.key).length > 1;
            topicRow(d3.select(this), maxCat, conTags ? (r.key === currentCat ? "▾" : "▸") : "");
        })
        .on("mouseenter", (event, r) => { if (currentCat == null) focusKey(r.key); })
        .on("mouseleave", () => focusKey(null))
        .on("click", (event, r) => clickCategory(r.key));

    // tags of the open category (Sin tema has a single tag, so no dropdown)
    const abierta = cats.filter(r => r.key === currentCat);
    if (!abierta.empty() && filasTags(currentCat).length > 1) {
        const tags = filasTags(currentCat);
        const maxTag = d3.max(tags, r => r.count);
        abierta.append("ul").attr("class", "topic-tags")
            .selectAll("li")
            .data(tags)
            .join("li")
            .attr("class", "topic-tag")
            .append("div")
            .attr("class", "topic-row tag-row")
            .call(topicRow, maxTag, "")
            .on("mouseenter", (event, r) => focusKey(r.key))
            .on("mouseleave", () => focusKey(null))
            .on("click", (event, r) => clickTag(r.key));
    }

    updateTopicRows(lockedTag);
    renderTagList();
    scrollToOpen();
}

// tesis of a tag, most representative first: closest to the middle of the tag's points
const ordenTag = new Map();
function tesisDeTag(cl) {
    if (!ordenTag.has(cl)) {
        const [cx, cy] = centroUmap.get(cl);
        ordenTag.set(cl, d3.sort(tesis.filter(p => p.cluster === cl),
            p => Math.hypot(p.umap_x - cx, p.umap_y - cy)));
    }
    return ordenTag.get(cl);
}

const PAGE = 10;
let shownTesis = PAGE; // how many tesis of the locked tag are listed; back to PAGE on a new lock

// list of the locked tag's tesis, under its row in the aside, with "Show more" at the end
function renderTagList() {
    d3.selectAll("#topics .tag-tesis").remove();
    if (lockedTag == null) return;
    const li = d3.selectAll("#topics .topic-tag").filter(r => r.key === lockedTag);
    if (li.empty()) return;

    const orden = tesisDeTag(lockedTag);
    const ul = li.append("ul").attr("class", "tag-tesis")
        .style("--fill", TAG_COLOR.get(lockedTag));

    const items = ul.selectAll("li.tesis-item")
        .data(orden.slice(0, shownTesis))
        .join("li")
        .attr("class", "tesis-item")
        .on("mouseenter", (event, d) => previewRing(d))
        .on("mouseleave", () => previewRing(null))
        .on("click", (event, d) => showTesis(d));
    items.append("p").attr("class", "tesis-rubro").text(d => d.rubro);
    items.append("p").attr("class", "tesis-meta").text(d => `${d.numero_tesis} · ${d.anio}`);
    markSelected();

    const resto = orden.length - shownTesis;
    if (resto > 0) {
        ul.append("li").append("button")
            .attr("type", "button")
            .attr("class", "tesis-more")
            .text(`Show ${Math.min(PAGE, resto)} more (${fmt(resto)} remaining)`)
            .on("click", () => { shownTesis += PAGE; renderTagList(); });
    }
}

// mark the selected tesis in the tag list, if it is listed
function markSelected() {
    d3.selectAll("#topics .tesis-item").classed("is-selected", d => d === selection);
}

// keep the open category visible inside the aside (without scrolling the page)
function scrollToOpen() {
    const box = document.querySelector("#topics");
    const el = box.querySelector(".topic-cat.is-open");
    if (!el) return;
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTop = top - 8;
}

// dim the rows that aren't in focus and mark the locked tag
function updateTopicRows(activo) {
    d3.selectAll("#topics .cat-row").classed("is-dim", r =>
        currentCat == null ? activo != null && r.key !== activo : r.key !== currentCat);
    d3.selectAll("#topics .tag-row")
        .classed("is-dim", r => activo != null && r.key !== activo)
        .classed("is-selected", r => r.key === lockedTag);
}

renderTopics();

const esTop = d => d.tema.es_top;

const centros = d3.rollup(
    tesis.filter(esTop),
    v => [d3.mean(v, d => x(d.umap_x)), d3.mean(v, d => y(d.umap_y))],
    d => d.cluster
);

const labels = capa.append("g")
    .selectAll("text")
    .data(Array.from(centros))
    .join("text")
    .attr("x", ([, c]) => c[0])
    .attr("y", ([, c]) => c[1])
    .attr("text-anchor", "middle")
    .attr("class", "map-label");

// paint the map. `cat`: selected category (others grayed, its tags shaded) or null.
// `focus`: legend item hovered or locked — a category when cat is null, a tag cluster otherwise.
// A focused tag is the only thing in colour: its sibling tags go gray like the other categories
let raised = false; // whether a tag's points were moved to the front
function paintPoints(cat, focus = null) {
    const tagFocus = cat != null && focus != null;
    const enFoco = p => focus == null || (cat == null ? p.tema.category === focus : p.cluster === focus);

    points
        .attr("fill", p => {
            if (cat == null) return enFoco(p) ? color(p) : GRIS;
            if (tagFocus) return enFoco(p) ? tagColor(p) : GRIS;
            return p.tema.category === cat ? tagColor(p) : GRIS;
        })
        .attr("fill-opacity", p => {
            if (cat == null) return focus == null ? opacity(p) : enFoco(p) ? 0.9 : 0.12;
            if (tagFocus) return enFoco(p) ? 1 : 0.12;
            return p.tema.category === cat ? 1 : 0.15; // solid, so overlap doesn't darken dense tags
        });

    // draw the focused tag on top so gray points never cover it; otherwise restore the data order
    if (tagFocus) {
        points.filter(p => p.cluster === focus).raise();
        raised = true;
    } else if (raised) {
        points.order();
        raised = false;
    }
    showTagLabel(tagFocus ? focus : null);

    labels.style("opacity", ([cl]) => {
        const t = temaPorCluster.get(cl);
        const visible = cat == null
            ? focus == null || t.category === focus
            : t.category === cat && (focus == null || cl === focus);
        return visible ? 1 : 0.2;
    });
}

// hovering a row in the aside previews it on the map and dims the other rows;
// with no hover (key = null) the view falls back to the locked tag, if any
function focusKey(key) {
    if (similarOn) return; // the similar-tesis view owns the map paint
    const activo = key ?? lockedTag;
    paintPoints(currentCat, activo);
    updateTopicRows(activo);
}

const puntosCategoria = cat => tesis.filter(p => p.tema.category === cat);
const puntosTag = cl => tesis.filter(p => p.cluster === cl);

// clicking a category: opens it (closing any other) and zooms to its area.
// Clicking the open one goes up a level: unlocks the tag, or with none locked closes it
function clickCategory(cat) {
    if (cat !== currentCat) {
        if (similarOn) clearSimilar();
        highlightCategory(cat);
        zoomToFit(puntosCategoria(cat), 0.05);
    } else if (lockedTag != null) {
        backToCategory();
    } else {
        close();
        resetZoom();
    }
}

// clicking a tag toggles the lock on it and zooms to where most of its points are
// (unlocking zooms back to the category)
function clickTag(cl) {
    if (similarOn) clearSimilar();
    lockedTag = lockedTag === cl ? null : cl;
    shownTesis = PAGE;
    previewRing(null);
    focusKey(cl);
    renderTagList();
    zoomToFit(lockedTag != null ? puntosTag(lockedTag) : puntosCategoria(currentCat),
        lockedTag != null ? 0.1 : 0.05);
}

// drop the tag lock, show all the category's tags again and zoom back to it
function backToCategory() {
    if (currentCat == null) return;
    if (similarOn) clearSimilar();
    lockedTag = null;
    previewRing(null);
    focusKey(null);
    renderTagList();
    zoomToFit(puntosCategoria(currentCat), 0.05);
}

// gray out every category except `cat` and shade its tags; null restores the default view
function highlightCategory(cat) {
    currentCat = cat;
    lockedTag = null;
    previewRing(null); // its list item may vanish before mouseleave fires
    paintPoints(cat);
    renderTopics();
}

const zoom = d3.zoom()
    .scaleExtent([0.8, 20])
    .translateExtent([[-100, -100], [width + 100, height + 100]])
    .on("zoom", ({ transform }) => {
        zoomK = transform.k;
        capa.attr("transform", transform);
        points.attr("r", pointR());
        sizeRing();
        sizeSimilar();
        sizeTagLabel();
        labels.style("font-size", `${12 / transform.k}px`)
            .style("stroke-width", `${3 / transform.k}px`);
    });


svg.call(zoom);
function resetZoom() {
    svg.transition().duration(600).call(zoom.transform, d3.zoomIdentity);
}
// Reset: back to the starting view (no selection, main topic colours, fully zoomed out)
d3.select("#ver-todo").on("click", event => {
    event.stopPropagation(); // the button sits over the map; keep the click from reaching the svg
    close();
    resetZoom();
});

// show tesis functionality in aside 

let selection = null;
const text = new Map();

const loadText = id => {
    if (!text.has(id)) text.set(id, d3.json(`data/json_input/tesis_files/${id}.json`));
    return text.get(id);
};

// similar tesis: each tesis carries its 10 nearest neighbors as [tesis_id, similarity]
const SHOW_LINES = true; // set to false to keep only the neighbor rings
const porId = new Map(tesis.map(d => [d.tesis_id, d]));
const vecinos = d => d.neighbors.map(([id, score]) => ({ d: porId.get(id), score }));
let similarOn = false; // sticky: while on, every new selection shows its own neighbors

// neighbor lines + rings, created before the selection ring so they sit under it
const capaSim = capa.append("g").attr("class", "similares").style("display", "none");
const lineasSim = capaSim.append("g");
const anillosSim = capaSim.append("g");

// selection ring: a white halo behind a ring in the category colour,
// sized like the points so it stays proportional at any zoom level
const anillo = capa.append("g").attr("class", "anillo").style("display", "none");
const halo = anillo.append("circle").attr("class", "anillo-halo");
const ring = anillo.append("circle").attr("class", "anillo-ring");

// temporary ring while hovering a tesis in the tag list, so you see where it sits
const anilloPreview = capa.append("g").attr("class", "anillo").style("display", "none");
anilloPreview.append("circle").attr("class", "anillo-halo");
const ringPreview = anilloPreview.append("circle").attr("class", "anillo-ring");

function previewRing(d) {
    if (d == null) {
        anilloPreview.style("display", "none");
        return;
    }
    anilloPreview.style("display", null)
        .selectAll("circle").attr("cx", x(d.umap_x)).attr("cy", y(d.umap_y));
    ringPreview.attr("stroke", "#15181e"); // --ink (CSS variables don't work in SVG attributes)
    sizeRing();
}

function sizeRing() {
    anillo.selectAll("circle").attr("r", pointR() * 2);
    halo.attr("stroke-width", 2 / zoomK);
    ring.attr("stroke-width", 1 / zoomK);
    anilloPreview.selectAll("circle").attr("r", pointR() * 2.4);
    anilloPreview.select(".anillo-halo").attr("stroke-width", 2 / zoomK);
    ringPreview.attr("stroke-width", 1.2 / zoomK);
}

// name of the focused tag, written over the middle of its points (median, so outliers don't pull it away)
const centroTag = new Map(d3.rollups(tesis,
    v => [d3.median(v, p => x(p.umap_x)), d3.median(v, p => y(p.umap_y))],
    p => p.cluster));
const etiquetaTag = capa.append("text").attr("class", "tag-label")
    .attr("text-anchor", "middle").style("display", "none");

function showTagLabel(cl) {
    if (cl == null) {
        etiquetaTag.style("display", "none");
        return;
    }
    const [cx, cy] = centroTag.get(cl);
    etiquetaTag.style("display", null)
        .attr("x", cx).attr("y", cy)
        .text(temaPorCluster.get(cl).tag);
    sizeTagLabel();
}

function sizeTagLabel() {
    etiquetaTag.style("font-size", `${13 / zoomK}px`)
        .style("stroke-width", `${3 / zoomK}px`);
}

// neighbor rings are a bit smaller than the selection ring to keep the hierarchy
function sizeSimilar() {
    anillosSim.selectAll("circle").attr("r", pointR() * 1.6);
    anillosSim.selectAll(".anillo-halo").attr("stroke-width", 1.5 / zoomK);
    anillosSim.selectAll(".anillo-ring").attr("stroke-width", 0.75 / zoomK);
    lineasSim.selectAll("line").attr("stroke-width", 0.6 / zoomK);
}

// zoom so the tesis in `ds` fit, with a margin around them. `q` trims that share of
// outliers on each side (0.1 = fit the 10th–90th percentile), so a few strays far away
// don't keep the zoom wide; q = 0 fits every point
function zoomToFit(ds, q = 0) {
    const xs = ds.map(p => x(p.umap_x));
    const ys = ds.map(p => y(p.umap_y));
    const [ax, bx] = [d3.quantile(xs, q), d3.quantile(xs, 1 - q)];
    const [ay, by] = [d3.quantile(ys, q), d3.quantile(ys, 1 - q)];
    const m = 60;
    const k = Math.max(0.8, Math.min(12,
        (width - 2 * m) / (bx - ax || 1),
        (height - 2 * m) / (by - ay || 1)));
    const t = d3.zoomIdentity
        .translate(width / 2, height / 2)
        .scale(k)
        .translate(-(ax + bx) / 2, -(ay + by) / 2);
    svg.transition().duration(750).call(zoom.transform, t);
}

// fade the map except `d` and its neighbors, ring them, link them and zoom to fit
function drawSimilar(d) {
    const vs = vecinos(d);
    const ids = new Set([d.tesis_id, ...vs.map(v => v.d.tesis_id)]);

    points
        .attr("fill", p => ids.has(p.tesis_id) ? tagColor(p) : GRIS)
        .attr("fill-opacity", p => ids.has(p.tesis_id) ? 1 : 0.08);
    labels.style("opacity", 0.15);
    showTagLabel(null);

    const sx = x(d.umap_x), sy = y(d.umap_y);
    lineasSim.selectAll("line")
        .data(SHOW_LINES ? vs : [], v => v.d.tesis_id)
        .join("line")
        .attr("class", "linea-sim")
        .attr("x1", sx).attr("y1", sy)
        .attr("x2", v => x(v.d.umap_x))
        .attr("y2", v => y(v.d.umap_y));

    const rings = anillosSim.selectAll("g.vecino")
        .data(vs, v => v.d.tesis_id)
        .join(enter => {
            const g = enter.append("g").attr("class", "vecino");
            g.append("circle").attr("class", "anillo-halo");
            g.append("circle").attr("class", "anillo-ring");
            return g;
        })
        .attr("transform", v => `translate(${x(v.d.umap_x)},${y(v.d.umap_y)})`);
    rings.select(".anillo-ring").attr("stroke", v => tagColor(v.d));

    capaSim.style("display", null);
    sizeSimilar();
    zoomToFit([d, ...vs.map(v => v.d)]);
}

// hovering a row in the list highlights that neighbor's ring and line on the map
function hoverSimilar(t) {
    anillosSim.selectAll("g.vecino").classed("is-hover", v => v.d === t);
    lineasSim.selectAll("line").classed("is-hover", v => v.d === t);
}

function renderSimilarList(d) {
    const fmtScore = d3.format(".2f");
    const li = d3.select("#similares-list").attr("hidden", null).html("")
        .selectAll("li")
        .data(vecinos(d))
        .join("li")
        .on("mouseenter", (event, v) => hoverSimilar(v.d))
        .on("mouseleave", () => hoverSimilar(null))
        .on("click", (event, v) => showTesis(v.d));

    li.append("span").attr("class", "swatch").style("background", v => tagColor(v.d));
    const body = li.append("div");
    body.append("p").attr("class", "sim-rubro").text(v => v.d.rubro);
    body.append("p").attr("class", "sim-meta")
        .text(v => `${v.d.numero_tesis} · ${v.d.anio} · similarity ${fmtScore(v.score)}`);
}

function enableSimilar(d) {
    similarOn = true;
    d3.select("#ver-similares").text("Hide similar tesis");
    drawSimilar(d);
    renderSimilarList(d);
}

// back to the single-selection view (the selection itself is kept)
function clearSimilar() {
    similarOn = false;
    capaSim.style("display", "none");
    d3.select("#ver-similares").text("See similar tesis");
    d3.select("#similares-list").attr("hidden", true).html("");
    paintPoints(currentCat, lockedTag);
}


function showTesis(d) {

    selection = d;
    anillo.style("display", null);
    anillo.selectAll("circle")
        .attr("cx", x(d.umap_x))
        .attr("cy", y(d.umap_y));
    ring.attr("stroke", tagColor(d));
    sizeRing();
    previewRing(null);
    // a tesis of the locked tag keeps the tag locked (and its list open); any other opens its category
    if (d.tema.category === currentCat && d.cluster === lockedTag) markSelected();
    else highlightCategory(d.tema.category);

    const panel = d3.select("#detail").html("");

    panel.append("small")
        .text(`${d.numero_tesis} · Registro ${d.tesis_id}`);
    panel.append("h2").text(d.rubro);
    panel.append("p").attr("class", "chip")
        .style("--cat", tagColor(d))
        .text(`${d.tema.category} · ${d.tema.tag}`);

    panel.append("button").attr("id", "ver-similares").attr("type", "button")
        .text(similarOn ? "Hide similar tesis" : "See similar tesis")
        .on("click", () => similarOn ? clearSimilar() : enableSimilar(d));
    panel.append("ol").attr("id", "similares-list").attr("hidden", true);

    const dl = panel.append("dl");
    const filas = [
        ["Época", d.epoca],
        ["Año", d.anio],
        ["Organo jurisdiccional", d.organo_juris],
        ["Tipo", d.tipo_tesis],
        ["Ponente", d.ponentes_nombres.join(", ") || "-"],
    ];

    for (const [tag, value] of filas) {
        dl.append("dt").text(tag);
        dl.append("dd").text(value);
    }

    const texto = panel.append("p").attr("class", "text").text("Loading text...");

    loadText(d.tesis_id).then(t => {
        if (selection === d) texto.text(t.texto);
    })

    panel.append("a").attr("href", `https://sjf2.scjn.gob.mx/detalle/tesis/${d.tesis_id}`)
        .attr("target", "_blank").attr("rel", "noopener")
        .text("Open source");

    document.querySelector("#detail").scrollTop = 0;
    if (similarOn) enableSimilar(d);
}

function close() {
    if (similarOn) clearSimilar();
    selection = null;
    anillo.style("display", "none");
    highlightCategory(null);
    d3.select("#detail").html("");
}

points.on("click", (event, d) => {
    event.stopPropagation();
    showTesis(d);
});

svg.on("click", close);
d3.select(window).on("keydown", event => {
    if (event.key !== "Escape") return;
    if (similarOn) clearSimilar(); // first Esc leaves the similar view, second closes the panel
    else close();
});

