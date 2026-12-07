// topics.js — the topics aside: categories, their tags and the locked tag's tesis list.
// Owns the selected category and the locked tag.
import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";
import {
    tr, tesis, fmt, tagCenterUmap, TAG_COLOR, PAGE,
    categoryRows, tagRows, categoryPoints, tagPoints, landmarks,
} from "./data.js";
import { paintPoints, previewRing, spotlightPin, zoomToFit, resetZoom } from "./map.js";
import {
    selection, similarOn, showTesis, clearSimilar, close, landmarkButton, openLandmark,
} from "./tesis.js";

// single-select state: one category, then optionally one of its tags
export let currentCat = null; // category opened from a tesis or the topics aside, or null
export let lockedTag = null;  // tag cluster clicked in the aside while a category is open, or null

let suggestedOpen = false; // whether the suggested tesis list is open; kept across re-renders

const maxCat = d3.max(categoryRows, r => r.count);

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
export function renderTopics() {
    const aside = d3.select("#topics-body").html(""); // the lookup section below it is static
    const head = aside.append("div").attr("class", "topics-head");
    head.append("span").text(tr("topics.title"));
    head.append("span").attr("class", "topics-total").text(tr("topics.total", fmt(tesis.length)));

    const cats = aside.append("ul").attr("class", "topics-list")
        .selectAll("li")
        .data(categoryRows)
        .join("li")
        .attr("class", "topic-cat")
        .style("--open", r => r.fill)
        .classed("is-open", r => r.key === currentCat);

    cats.append("div").attr("class", "topic-row cat-row")
        .each(function (r) {
            const hasTags = tagRows(r.key).length > 1;
            topicRow(d3.select(this), maxCat, hasTags ? (r.key === currentCat ? "▾" : "▸") : "");
        })
        .on("mouseenter", (event, r) => { if (currentCat == null) focusKey(r.key); })
        .on("mouseleave", () => focusKey(null))
        .on("click", (event, r) => clickCategory(r.key));

    // tags of the open category (Sin tema has a single tag, so no dropdown)
    const openRow = cats.filter(r => r.key === currentCat);
    if (!openRow.empty() && tagRows(currentCat).length > 1) {
        const tags = tagRows(currentCat);
        const maxTag = d3.max(tags, r => r.count);
        openRow.append("ul").attr("class", "topic-tags")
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

    // suggested tesis: every landmark, under the topics (the open one is marked).
    // Collapsed by default; the title opens and closes the list
    const suggested = aside.append("section").attr("class", "other-starts");
    const toggle = suggested.append("h3").append("button")
        .attr("type", "button")
        .attr("class", "other-starts-toggle")
        .attr("aria-expanded", suggestedOpen)
        .on("click", () => {
            suggestedOpen = !suggestedOpen;
            toggle.attr("aria-expanded", suggestedOpen);
            toggle.select(".chevron").text(suggestedOpen ? "▾" : "▸");
            list.attr("hidden", suggestedOpen ? null : true);
        });
    toggle.append("span").attr("class", "chevron").text(suggestedOpen ? "▾" : "▸");
    toggle.append("span").text(tr("topics.suggested"));
    toggle.append("span").attr("class", "topic-count").text(landmarks.length);

    const list = suggested.append("div").attr("class", "start-list")
        .attr("hidden", suggestedOpen ? null : true);
    list.selectAll("button")
        .data(landmarks)
        .join("button")
        .call(landmarkButton, openLandmark)
        .on("mouseenter", (event, s) => spotlightPin(s)) // show where it is on the map
        .on("mouseleave", () => spotlightPin(null));

    updateTopicRows(lockedTag);
    renderTagList();
    markSelected();
    scrollToOpen();
}

// tesis of a tag, most representative first: closest to the middle of the tag's points
const tagOrder = new Map();
function tesisOfTag(cl) {
    if (!tagOrder.has(cl)) {
        const [cx, cy] = tagCenterUmap.get(cl);
        tagOrder.set(cl, d3.sort(tesis.filter(p => p.cluster === cl),
            p => Math.hypot(p.umap_x - cx, p.umap_y - cy)));
    }
    return tagOrder.get(cl);
}

let shownTesis = PAGE; // how many tesis of the locked tag are listed; back to PAGE on a new lock

// list of the locked tag's tesis, under its row in the aside, with "Show more" at the end
function renderTagList() {
    d3.selectAll("#topics .tag-tesis").remove();
    if (lockedTag == null) return;
    const li = d3.selectAll("#topics .topic-tag").filter(r => r.key === lockedTag);
    if (li.empty()) return;

    const ordered = tesisOfTag(lockedTag);
    const ul = li.append("ul").attr("class", "tag-tesis")
        .style("--fill", TAG_COLOR.get(lockedTag));

    const items = ul.selectAll("li.tesis-item")
        .data(ordered.slice(0, shownTesis))
        .join("li")
        .attr("class", "tesis-item")
        .on("mouseenter", (event, d) => previewRing(d))
        .on("mouseleave", () => previewRing(null))
        .on("click", (event, d) => showTesis(d));
    items.append("p").attr("class", "tesis-rubro").text(d => d.rubro);
    items.append("p").attr("class", "tesis-meta").text(d => `${d.numero_tesis} · ${d.anio}`);
    markSelected();

    const remaining = ordered.length - shownTesis;
    if (remaining > 0) {
        ul.append("li").append("button")
            .attr("type", "button")
            .attr("class", "tesis-more")
            .text(tr("topics.more", Math.min(PAGE, remaining), fmt(remaining)))
            .on("click", () => { shownTesis += PAGE; renderTagList(); });
    }
}

// mark the selected tesis in the tag list and in the suggested tesis, if it is listed
export function markSelected() {
    d3.selectAll("#topics .tesis-item").classed("is-selected", d => d === selection);
    d3.selectAll("#topics .landmark-btn").classed("is-selected", s => s.d === selection);
}

// keep the open category visible inside the aside (without scrolling the page)
function scrollToOpen() {
    const box = document.querySelector("#topics-body"); // the scrolling part of the aside
    const el = box.querySelector(".topic-cat.is-open");
    if (!el) return;
    // #topics-body is positioned, so offsetTop is already relative to it
    const top = el.offsetTop;
    if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTop = top - 8;
}

// dim the rows that aren't in focus and mark the locked tag
function updateTopicRows(active) {
    d3.selectAll("#topics .cat-row").classed("is-dim", r =>
        currentCat == null ? active != null && r.key !== active : r.key !== currentCat);
    d3.selectAll("#topics .tag-row")
        .classed("is-dim", r => active != null && r.key !== active)
        .classed("is-selected", r => r.key === lockedTag);
}

// hovering a row in the aside previews it on the map and dims the other rows;
// with no hover (key = null) the view falls back to the locked tag, if any
function focusKey(key) {
    if (similarOn) return; // the similar-tesis view owns the map paint
    const active = key ?? lockedTag;
    paintPoints(currentCat, active);
    updateTopicRows(active);
}

// clicking a category: opens it (closing any other) and zooms to its area.
// Clicking the open one goes up a level: unlocks the tag, or with none locked closes it
function clickCategory(cat) {
    if (cat !== currentCat) {
        if (similarOn) clearSimilar();
        highlightCategory(cat);
        zoomToFit(categoryPoints(cat), 0.05);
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
    zoomToFit(lockedTag != null ? tagPoints(lockedTag) : categoryPoints(currentCat),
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
    zoomToFit(categoryPoints(currentCat), 0.05);
}

// gray out every category except `cat` and shade its tags; null restores the default view
export function highlightCategory(cat) {
    currentCat = cat;
    lockedTag = null;
    previewRing(null); // its list item may vanish before mouseleave fires
    spotlightPin(null); // same for a suggested tesis button
    paintPoints(cat);
    renderTopics();
}
