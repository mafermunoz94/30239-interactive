// main.js — entry point: builds the first view and wires the page's controls.
//   data.js    settings, data loading, lookups and colors
//   map.js     the SVG map: points, landmark pins, rings, tag label and zoom
//   topics.js  the topics aside (categories, tags, tag tesis list)
//   tesis.js   the selected tesis: detail panel and similar tesis
import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";
import { tr, byId, landmarks } from "./data.js";
import { svg, points, pins, resetZoom, zoomTo } from "./map.js";
import { renderTopics } from "./topics.js";
import { similarOn, showTesis, close, clearSimilar, landmarkButton, openLandmark } from "./tesis.js";

renderTopics();

// welcome popup, step 2: the featured landmarks. Picking one closes the popup
// (through the explore button, so welcome.js keeps its own state) and flies to it
d3.select("#relevant-tesis").html("")
    .append("div").attr("class", "start-cards")
    .selectAll("button")
    .data(landmarks.filter(s => s.featured))
    .join("button")
    .call(landmarkButton, s => {
        document.querySelector("#explore").click();
        openLandmark(s);
    });

// Reset: back to the starting view (no selection, main topic colours, fully zoomed out)
d3.select("#reset-view").on("click", event => {
    event.stopPropagation(); // the button sits over the map; keep the click from reaching the svg
    close();
    resetZoom();
});

// lookup section opens and closes from its title; opening puts the cursor in the box
const lookupToggle = d3.select("#lookup-toggle").on("click", () => {
    const open = lookupToggle.attr("aria-expanded") !== "true";
    lookupToggle.attr("aria-expanded", open);
    lookupToggle.select(".chevron").text(open ? "▾" : "▸");
    d3.select("#lookup").attr("hidden", open ? null : true);
    if (open) d3.select("#lookup-input").node().focus();
});

// lookup by Registro (tesis_id): exact match opens the tesis and zooms the map to it
d3.select("#lookup").on("submit", event => {
    event.preventDefault();
    const value = d3.select("#lookup-input").property("value").trim();
    const msg = d3.select("#lookup-msg");
    const d = byId.get(Number(value)) ?? byId.get(value);
    if (!value || !d) {
        msg.attr("hidden", null).text(value ? tr("lookup.notFound", value) : tr("lookup.empty"));
        return;
    }
    msg.attr("hidden", true).text("");
    showTesis(d);
    if (!similarOn) zoomTo(d); // the similar view zooms to fit the neighbors itself
});

points.on("click", (event, d) => {
    event.stopPropagation();
    showTesis(d);
});

pins.on("click", (event, s) => {
    event.stopPropagation();
    showTesis(s.d);
});

svg.on("click", close);
d3.select(window).on("keydown", event => {
    if (event.key !== "Escape") return;
    if (similarOn) clearSimilar(); // first Esc leaves the similar view, second closes the panel
    else close();
});
