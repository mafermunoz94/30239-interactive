// map.js — the SVG map: points, landmark pins, rings, tag label and zoom.
// Owns the zoom level; other modules draw on it through the functions exported here.
import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";
import {
    width, height, pad, radius, hoverScale, tr, tesis, topicByCluster,
    color, tagColor, opacity, GRAY, landmarks, landmarkOf,
} from "./data.js";

export let zoomK = 1; // current zoom scale
export const pointR = () => radius / Math.sqrt(zoomK); // point radius at the current zoom

// dimensions given structure of the data (range of x and y coordinates)
const [x0, x1] = d3.extent(tesis, d => d.umap_x);
const [y0, y1] = d3.extent(tesis, d => d.umap_y);
const k = Math.min((width - 2 * pad) / (x1 - x0), (height - 2 * pad) / (y1 -
    y0));
export const x = d3.scaleLinear().domain([x0, x1]).range([pad, pad + k * (x1 -
    x0)]);
export const y = d3.scaleLinear().domain([y0, y1]).range([pad + k * (y1 - y0),
    pad]);

// create svg container
export const svg = d3.select("#map")
    .append("svg")
    .attr("width", "100%")
    .attr("viewBox", [0, 0, width, height]);

const sortedTesis = d3.sort(tesis, d => (d.cluster === -1 ? 0 : 1));

// zoom into points
const zoomLayer = svg.append("g");

const mapEl = document.querySelector("#map");
const tooltip = d3.select("#tooltip");

// Display the points (tesis) using their (x,y) coordinates 
export const points = zoomLayer.append("g")
    .selectAll("circle")
    .data(sortedTesis)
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
        d3.select(event.currentTarget).attr("r", pointR() * hoverScale);
    })
    .on("mousemove", moveTooltip)
    .on("mouseleave", (event) => {
        tooltip.attr("hidden", true);
        d3.select(event.currentTarget).attr("r", pointR());
    });

// the tooltip follows the cursor, flipping to the left near the map's right edge and
// above the cursor near the bottom edge (so it never overflows the page and resizes the map)
function moveTooltip(event) {
    const [mx, my] = d3.pointer(event, mapEl);
    const flipLeft = mx > mapEl.clientWidth - 260;
    const flipUp = my > mapEl.clientHeight - 120;
    tooltip.style("left", `${flipLeft ? mx - 252 : mx + 12}px`)
        .style("top", flipUp ? null : `${my + 12}px`)
        .style("bottom", flipUp ? `${mapEl.clientHeight - my + 12}px` : null);
}

// paint the map. `cat`: selected category (others grayed, its tags shaded) or null.
// `focus`: legend item hovered or locked — a category when cat is null, a tag cluster otherwise.
// A focused tag is the only thing in color: its sibling tags go gray like the other categories
let raised = false; // whether a tag's points were moved to the front
export function paintPoints(cat, focus = null) {
    const tagFocus = cat != null && focus != null;
    const inFocus = p => focus == null || (cat == null ? p.tema.category === focus : p.cluster === focus);

    points
        .attr("fill", p => {
            if (cat == null) return inFocus(p) ? color(p) : GRAY;
            if (tagFocus) return inFocus(p) ? tagColor(p) : GRAY;
            return p.tema.category === cat ? tagColor(p) : GRAY;
        })
        .attr("fill-opacity", p => {
            if (cat == null) return focus == null ? opacity(p) : inFocus(p) ? 0.9 : 0.12;
            if (tagFocus) return inFocus(p) ? 1 : 0.12;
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

    // landmarks in the faded part of the map fade with it
    fadeLandmarks(s => cat == null
        ? focus == null || s.d.tema.category === focus
        : s.d.tema.category === cat && (!tagFocus || s.d.cluster === focus));
}

// selected by class (not a variable) so this works before the landmark layer is built
export function fadeLandmarks(visible) {
    d3.selectAll("#map .landmark").style("opacity", s => visible(s) ? 1 : 0.2);
}

// neighbor lines + dots, created before the selection ring so they sit under it
export const similarLayer = zoomLayer.append("g").attr("class", "similar").style("display", "none");
export const similarLines = similarLayer.append("g");
const similarTicks = similarLayer.append("g"); // from a spread-out dot back to its true position
export const similarDots = similarLayer.append("g");

// ---------- Landmarks ----------
// bigger pins in the tag colour with a white halo and a dark ring, above the points and
// under the neighbor dots and the selection ring. Hover shows the hook; click opens the tesis (see main.js)
const landmarkLayer = zoomLayer.insert("g", ".similar").attr("class", "landmarks");
export const pins = landmarkLayer.selectAll("g")
    .data(landmarks)
    .join("g")
    .attr("class", "landmark")
    .attr("transform", s => `translate(${x(s.d.umap_x)},${y(s.d.umap_y)})`)
    .on("mouseenter", (event, s) => {
        tooltip.attr("hidden", null)
            .style("--cat", tagColor(s.d))
            .html(`<strong>${s.hook}</strong><span class="tt-meta">${tr("tooltip.start")} · ${s.d.tema.category} · ${s.d.anio}</span>`);
        d3.select(event.currentTarget).classed("is-hover", true);
        sizeLandmarks();
    })
    .on("mousemove", moveTooltip)
    .on("mouseleave", event => {
        tooltip.attr("hidden", true);
        d3.select(event.currentTarget).classed("is-hover", false);
        sizeLandmarks();
    });
pins.append("circle").attr("class", "landmark-halo");
pins.append("circle").attr("class", "landmark-dot").attr("fill", s => tagColor(s.d));

function sizeLandmarks() {
    pins.each(function () {
        const g = d3.select(this);
        const r = pointR() * (g.classed("is-spotlight") ? 5.5 : g.classed("is-hover") ? 4 : 3.2);
        g.select(".landmark-halo").attr("r", r).attr("stroke-width", 2.5 / zoomK);
        g.select(".landmark-dot").attr("r", r).attr("stroke-width", 1 / zoomK);
    });
}
sizeLandmarks();

// a suggested tesis hovered in the topics aside: its pin grows, comes to the front and shows
// even where the map is faded, so you can see where it sits. null puts it back
export function spotlightPin(s) {
    pins.classed("is-spotlight", p => p === s);
    if (s) pins.filter(p => p === s).raise();
    sizeLandmarks();
}

// selection ring: a white halo behind a ring in the category colour,
// sized like the points so it stays proportional at any zoom level
const ringGroup = zoomLayer.append("g").attr("class", "ring").style("display", "none");
const halo = ringGroup.append("circle").attr("class", "ring-halo");
const ring = ringGroup.append("circle").attr("class", "ring-stroke");
let ringed = null; // the tesis the selection ring is on (the selected tesis), or null

// temporary ring while hovering a tesis in the tag list, so you see where it sits
const previewGroup = zoomLayer.append("g").attr("class", "ring").style("display", "none");
previewGroup.append("circle").attr("class", "ring-halo");
const ringPreview = previewGroup.append("circle").attr("class", "ring-stroke");

export function showRing(d) {
    ringed = d;
    ringGroup.style("display", null);
    ringGroup.selectAll("circle")
        .attr("cx", x(d.umap_x))
        .attr("cy", y(d.umap_y));
    ring.attr("stroke", tagColor(d));
    sizeRing();
}

export function hideRing() {
    ringed = null;
    ringGroup.style("display", "none");
}

export function previewRing(d) {
    if (d == null) {
        previewGroup.style("display", "none");
        return;
    }
    previewGroup.style("display", null)
        .selectAll("circle").attr("cx", x(d.umap_x)).attr("cy", y(d.umap_y));
    ringPreview.attr("stroke", "#15181e"); // --ink (CSS variables don't work in SVG attributes)
    sizeRing();
}

function sizeRing() {
    // a selected landmark gets a wider ring, so it shows around the bigger pin
    ringGroup.selectAll("circle").attr("r", pointR() * (ringed && landmarkOf.has(ringed) ? 4.4 : 2));
    halo.attr("stroke-width", 2 / zoomK);
    ring.attr("stroke-width", 1 / zoomK);
    previewGroup.selectAll("circle").attr("r", pointR() * 2.4);
    previewGroup.select(".ring-halo").attr("stroke-width", 2 / zoomK);
    ringPreview.attr("stroke-width", 1.2 / zoomK);
}

// name of the focused tag, written over the middle of its points (median, so outliers don't pull it away)
const tagCenter = new Map(d3.rollups(tesis,
    v => [d3.median(v, p => x(p.umap_x)), d3.median(v, p => y(p.umap_y))],
    p => p.cluster));
const tagLabel = zoomLayer.append("text").attr("class", "tag-label")
    .attr("text-anchor", "middle").style("display", "none");

export function showTagLabel(cl) {
    if (cl == null) {
        tagLabel.style("display", "none");
        return;
    }
    const [cx, cy] = tagCenter.get(cl);
    tagLabel.style("display", null)
        .attr("x", cx).attr("y", cy)
        .text(topicByCluster.get(cl).tag);
    sizeTagLabel();
}

function sizeTagLabel() {
    tagLabel.style("font-size", `${13 / zoomK}px`)
        .style("stroke-width", `${3 / zoomK}px`);
}

// neighbor dots: a bit larger than a point, with a thin white outline so touching dots stay apart.
// `center` is the selected tesis (given when the view opens; zooming reuses the last one)
let similarCenter = null;
export function sizeSimilar(center = similarCenter) {
    similarCenter = center;
    similarDots.selectAll("circle")
        .attr("r", pointR() * 1.6)
        .attr("stroke-width", 0.6 / zoomK);
    similarLines.selectAll("line").attr("stroke-width", 0.6 / zoomK);
    spreadSimilar();
}

// neighbors that would overlap at this zoom are pushed apart just enough to stop touching,
// each with a thin tick back to its true position. Dots that don't overlap stay put, and as
// you zoom in (dots get smaller relative to the map) they slide back to where they belong
const SPREAD_GAP = 0.5;   // screen px kept between spread-out dots
const SPREAD_STEPS = 60;  // collision steps per layout: plenty for ~10 dots
function spreadSimilar() {
    const dots = similarDots.selectAll("circle");
    if (!similarCenter || dots.empty()) return;

    const gap = SPREAD_GAP / zoomK;
    const cx = x(similarCenter.umap_x), cy = y(similarCenter.umap_y);
    // the selection is fixed (fx/fy) and as big as its ring, so neighbors move away from it
    const center = { x: cx, y: cy, fx: cx, fy: cy, r: pointR() * (landmarkOf.has(similarCenter) ? 4.4 : 2) };
    const nodes = dots.data().map(v => ({ v, x0: x(v.d.umap_x), y0: y(v.d.umap_y), r: pointR() * 1.6 }));
    nodes.forEach(n => { n.x = n.x0; n.y = n.y0; });

    d3.forceSimulation([center, ...nodes])
        .force("collide", d3.forceCollide(n => n.r + gap).iterations(2))
        .stop()
        .tick(SPREAD_STEPS);

    const at = new Map(nodes.map(n => [n.v.d.tesis_id, n]));
    dots.attr("cx", v => at.get(v.d.tesis_id).x).attr("cy", v => at.get(v.d.tesis_id).y);
    similarLines.selectAll("line")
        .attr("x2", v => at.get(v.d.tesis_id).x)
        .attr("y2", v => at.get(v.d.tesis_id).y);
    similarTicks.selectAll("line")
        .data(nodes, n => n.v.d.tesis_id)
        .join("line")
        .attr("class", "neighbor-tick")
        .attr("x1", n => n.x0).attr("y1", n => n.y0)
        .attr("x2", n => n.x).attr("y2", n => n.y)
        .attr("stroke-width", 0.6 / zoomK);
}

// ---------- Zoom ----------
const zoom = d3.zoom()
    .scaleExtent([0.8, 20])
    .translateExtent([[-100, -100], [width + 100, height + 100]])
    .on("zoom", ({ transform }) => {
        zoomK = transform.k;
        zoomLayer.attr("transform", transform);
        points.attr("r", pointR());
        sizeRing();
        sizeSimilar();
        sizeTagLabel();
        sizeLandmarks();
    });


svg.call(zoom);
export function resetZoom() {
    svg.transition().duration(600).call(zoom.transform, d3.zoomIdentity);
}

// zoom so the tesis in `ds` fit, with a margin around them. `q` trims that share of
// outliers on each side (0.1 = fit the 10th–90th percentile), so a few strays far away
// don't keep the zoom wide; q = 0 fits every point
export function zoomToFit(ds, q = 0) {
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

// zoom in on a single tesis
export function zoomTo(d, k = 6) {
    const t = d3.zoomIdentity
        .translate(width / 2, height / 2)
        .scale(k)
        .translate(-x(d.umap_x), -y(d.umap_y));
    svg.transition().duration(750).call(zoom.transform, t);
}
