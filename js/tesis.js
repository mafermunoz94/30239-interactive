// tesis.js — the selected tesis: detail panel, similar tesis and landmark buttons
// (the buttons themselves are listed in the topics aside and the welcome popup).
// Owns the selection and whether the similar-tesis view is on.
import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";
import { tr, dataDir, SHOW_LINES, GRAY, tagColor, neighbors, landmarkOf } from "./data.js";
import {
    x, y, points, similarLayer, similarLines, similarDots,
    paintPoints, fadeLandmarks, showTagLabel, sizeSimilar,
    showRing, hideRing, previewRing, zoomToFit, zoomTo,
} from "./map.js";
import { currentCat, lockedTag, markSelected, highlightCategory } from "./topics.js";

// show tesis functionality in aside

export let selection = null;
const textCache = new Map();

const loadText = id => {
    if (!textCache.has(id)) textCache.set(id, d3.json(`${dataDir}/tesis_files/${id}.json`));
    return textCache.get(id);
};

export let similarOn = false; // sticky: while on, every new selection shows its own neighbors

// fade the map except `d` and its neighbors, ring them, link them and zoom to fit
function drawSimilar(d) {
    const vs = neighbors(d);
    const ids = new Set([d.tesis_id, ...vs.map(v => v.d.tesis_id)]);

    points
        .attr("fill", p => ids.has(p.tesis_id) ? tagColor(p) : GRAY)
        .attr("fill-opacity", p => ids.has(p.tesis_id) ? 1 : 0.08);
    showTagLabel(null);
    fadeLandmarks(s => ids.has(s.d.tesis_id));

    const sx = x(d.umap_x), sy = y(d.umap_y);
    similarLines.selectAll("line")
        .data(SHOW_LINES ? vs : [], v => v.d.tesis_id)
        .join("line")
        .attr("class", "similar-line")
        .attr("x1", sx).attr("y1", sy)
        .attr("x2", v => x(v.d.umap_x))
        .attr("y2", v => y(v.d.umap_y));

    // neighbors: solid, slightly larger dots (no rings, so close neighbors don't stack up);
    // only the selected tesis keeps a ring
    similarDots.selectAll("circle")
        .data(vs, v => v.d.tesis_id)
        .join("circle")
        .attr("class", "neighbor-dot")
        .attr("cx", v => x(v.d.umap_x))
        .attr("cy", v => y(v.d.umap_y))
        .attr("fill", v => tagColor(v.d));

    similarLayer.style("display", null);
    sizeSimilar(d); // sizes the dots and spreads out any that overlap
    zoomToFit([d, ...vs.map(v => v.d)]);
}

// hovering a row in the list highlights that neighbor's dot and line on the map,
// and brings the dot to the front so it is never hidden in a tight cluster
function hoverSimilar(t) {
    similarDots.selectAll("circle").classed("is-hover", v => v.d === t)
        .filter(v => v.d === t).raise();
    similarLines.selectAll("line").classed("is-hover", v => v.d === t);
}

function renderSimilarList(d) {
    const fmtScore = d3.format(".2f");
    const li = d3.select("#similar-list").attr("hidden", null).html("")
        .selectAll("li")
        .data(neighbors(d))
        .join("li")
        .on("mouseenter", (event, v) => hoverSimilar(v.d))
        .on("mouseleave", () => hoverSimilar(null))
        .on("click", (event, v) => showTesis(v.d));

    li.append("span").attr("class", "swatch").style("background", v => tagColor(v.d));
    const body = li.append("div");
    body.append("p").attr("class", "sim-rubro").text(v => v.d.rubro);
    body.append("p").attr("class", "sim-meta")
        .text(v => `${v.d.numero_tesis} · ${v.d.anio} · ${tr("detail.similarity", fmtScore(v.score))}`);
}

function enableSimilar(d) {
    similarOn = true;
    d3.select("#toggle-similar").text(tr("detail.hideSimilar"));
    drawSimilar(d);
    renderSimilarList(d);
}

// back to the single-selection view (the selection itself is kept)
export function clearSimilar() {
    similarOn = false;
    similarLayer.style("display", "none");
    d3.select("#toggle-similar").text(tr("detail.seeSimilar"));
    d3.select("#similar-list").attr("hidden", true).html("");
    paintPoints(currentCat, lockedTag);
}

// a landmark card/row: colour dot · hook · "Category · year". Click opens it on the map
export function landmarkButton(sel, onPick) {
    sel.attr("type", "button")
        .attr("class", "landmark-btn")
        .on("click", (_, s) => onPick(s));
    sel.append("span").attr("class", "swatch").style("background", s => tagColor(s.d));
    const body = sel.append("span").attr("class", "landmark-body");
    body.append("span").attr("class", "landmark-hook").text(s => s.hook);
    body.append("span").attr("class", "landmark-meta").text(s => `${s.d.tema.category} · ${s.d.anio}`);
}

export function openLandmark(s) {
    showTesis(s.d);
    if (!similarOn) zoomTo(s.d);
}


export function showTesis(d) {

    selection = d;
    showRing(d);
    previewRing(null);
    // a tesis of the locked tag keeps the tag locked (and its list open); any other opens its category
    if (d.tema.category === currentCat && d.cluster === lockedTag) markSelected();
    else highlightCategory(d.tema.category);

    const panel = d3.select("#detail").html("");

    panel.append("small")
        .text(`${d.numero_tesis} · ${tr("detail.registro")} ${d.tesis_id}`);
    // a landmark's hook reads as a plain-language subtitle above the rubro
    const ownLandmark = landmarkOf.get(d);
    if (ownLandmark) panel.append("p").attr("class", "detail-hook").text(ownLandmark.hook);
    panel.append("h2").text(d.rubro);
    panel.append("p").attr("class", "chip")
        .style("--cat", tagColor(d))
        .text(`${d.tema.category} · ${d.tema.tag}`);

    // two actions side by side: similar tesis, and the tesis on the SCJN site
    const actions = panel.append("div").attr("class", "detail-actions");
    actions.append("button").attr("id", "toggle-similar").attr("type", "button")
        .text(tr(similarOn ? "detail.hideSimilar" : "detail.seeSimilar"))
        .on("click", () => similarOn ? clearSimilar() : enableSimilar(d));
    actions.append("a").attr("class", "source-link")
        .attr("href", `https://sjf2.scjn.gob.mx/detalle/tesis/${d.tesis_id}`)
        .attr("target", "_blank").attr("rel", "noopener")
        .text(`${tr("detail.source")} ↗`);
    panel.append("ol").attr("id", "similar-list").attr("hidden", true);

    const dl = panel.append("dl");
    const rows = [
        [tr("detail.epoca"), d.epoca],
        [tr("detail.year"), d.anio],
        [tr("detail.organo"), d.organo_juris],
        [tr("detail.type"), d.tipo_tesis],
        [tr("detail.ponente"), d.ponentes_nombres.join(", ") || "-"],
    ];

    for (const [tag, value] of rows) {
        dl.append("dt").text(tag);
        dl.append("dd").text(value);
    }

    const textEl = panel.append("p").attr("class", "text").text(tr("detail.loading"));

    loadText(d.tesis_id).then(t => {
        if (selection === d) textEl.text(t.texto);
    })

    document.querySelector("#detail").scrollTop = 0;
    if (similarOn) enableSimilar(d);
}

export function close() {
    if (similarOn) clearSimilar();
    selection = null;
    hideRing();
    highlightCategory(null);
    d3.select("#detail").html("");
}
