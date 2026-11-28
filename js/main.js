import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";
//console.log(d3.version);

// general dimension parameters
const width = 900;
const height = 650;
const pad = 20;
const radius = 2.2;

// load data
const temas = await d3.json("data/json_input/temas.json");
const tesis = await d3.json("data/json_input/tesis.json");

const temaPorCluster = new Map(temas.map(t => [t.cluster, t]));
tesis.forEach(d => { d.tema = temaPorCluster.get(d.cluster); });
//console.log(tesis.length, tesis[0]);
//console.log(d3.rollup(tesis, v => v.length, d => d.cluster));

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
    "Derechos humanos": "#4e79a7",
    "Penal": "#e15759",
    "Civil": "#f28e2b",
    "Laboral": "#59a14f",
    "Fiscal": "#edc948",
    "Financiero": "#b07aa1",
    "Ambiental": "#76b7b2",
    "Especializado": "#ff9da7",
    "Gobierno y electoral": "#9c755f",
    "Procesal": "#7b8494",   // muted on purpose (procedural elements rather than substantive)
    "Sin tema": "#dde0e5",   // noise
};


const color = d => COLOR_PER_CATEGORY[d.tema.category] ?? "#dde0e5";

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
            .html(`<strong>${d.tema.tag}</strong><br>${d.tema.category} ·${d.epoca} · ${d.anio}`);
        d3.select(event.currentTarget).attr("r", 5);
    })
    .on("mousemove", (event) => {
        const [mx, my] = d3.pointer(event, mapa);
        const izquierda = mx > mapa.clientWidth - 260; // near the right edge?
        tooltip.style("left", `${izquierda ? mx - 252 : mx + 12}px
`).style("top", `${my + 12}px`);
    })
    .on("mouseleave", (event) => {
        tooltip.attr("hidden", true);
        d3.select(event.currentTarget).attr("r", radius);
    });

const conteo = d3.rollups(tesis, v => v.length, d => d.tema.category)
    .sort((a, b) => d3.descending(a[1], b[1]));
const filas = conteo.filter(([c]) => c !== "Sin tema")
    .concat(conteo.filter(([c]) => c === "Sin tema"));

const item = d3.select("#legend")
    .selectAll("div")
    .data(filas)
    .join("div")
    .attr("class", "legend-item");

item.append("span").attr("class", "dot")
    .style("background", ([c]) => COLOR_PER_CATEGORY[c]);
item.append("span").text(([c]) => c);
item.append("span").attr("class", "count")
    .text(([, n]) => n.toLocaleString("es-MX"));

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
    .attr("class", "map-label")
    .text(([cluster]) => temaPorCluster.get(cluster).tag);

const zoom = d3.zoom()
    .scaleExtent([0.8, 20])
    .translateExtent([[-100, -100], [width + 100, height + 100]])
    .on("zoom", ({ transform }) => {
        capa.attr("transform", transform);
        points.attr("r", radius / Math.sqrt(transform.k));
        labels.style("font-size", `${12 / transform.k}px`)
            .style("stroke-width", `${3 / transform.k}px`);
    });


svg.call(zoom);
d3.select("#ver-todo").on("click", () => {
    svg.transition().duration(600).call(zoom.transform, d3.zoomIdentity);
});

function showTesis(d) {

    const panel = document.querySelector("#legend");

    content = panel.selectAll("text").join()
}