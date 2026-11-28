import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";
console.log(d3.version);

// general dimension parameters
const width = 900;
const height = 650;
const pad = 20;

// load data
const temas = await d3.json("data/temas.json");
const clusters = await d3.json("data/tesis_points.json");
const tesis = await d3.json("data/tesis.json");
console.log(clusters);


// dimensions given structure of the data 
const [x0, x1] = d3.extent(tesis, d => d.umap_x);
const [y0, y1] = d3.extent(tesis, d => d.umap_y);
const k = Math.min((width - 2 * pad) / (x1 - x0), (height - 2 * pad) / (y1 -
    y0));
const x = d3.scaleLinear().domain([x0, x1]).range([pad, pad + k * (x1 -
    x0)]);
const y = d3.scaleLinear().domain([y0, y1]).range([pad + k * (y1 - y0),
    pad]);

// start creating the clusters 
let svg = d3.select("#map")
    .append("svg")
    .attr("width", "100%")
    .attr("viewBox", [0, 0, width, height]);

const ordenados = d3.sort(tesis, d => (d.cluster === -1 ? 0 : 1));

const top = temas.filter(t => t.es_top).map(t => t.cluster);
const colorTop = d3.scaleOrdinal()
    .domain(top)
    .range(d3.schemeTableau10)
    .unknown("#a9b0ba"); // the other 49 clusters

const color = d => (d.cluster === -1 ? "#d3d7dd" : colorTop(d.cluster));
const esTop = d => top.includes(d.cluster);

// legend
const filas = temas.filter(t => t.es_top).concat([{
    category: "Otros temas", cluster: null
}, { category: "Sin tema claro", cluster: -1 }]);


const item = d3.select("#legend")
    .selectAll("div")
    .data(filas)
    .join("div")
    .attr("class", "legend-item");

item.append("span")
    .attr("class", "dot")
    .style("background", t => (t.cluster === -1 ? "#d3d7dd" : colorTop(t.cluster)));
item.append("span").text(t => t.category);


// labels at each top topic's centre
const centros = d3.rollup(
    tesis.filter(esTop),
    v => [d3.mean(v, d => x(d.umap_x)), d3.mean(v, d => y(d.umap_y))],
    d => d.cluster
);



svg.append("g")
    .selectAll("circle")
    .data(ordenados)
    .join("circle")
    .attr("cx", d => x(d.umap_x))
    .attr("cy", d => y(d.umap_y))
    .attr("r", 2.2)
    .attr("fill", color)
    .attr("fill-opacity", d => (esTop(d) ? 0.85 : 0.4));


svg.append("g")
    .selectAll("text")
    .data(Array.from(centros))
    .join("text")
    .attr("x", ([, c]) => c[0])
    .attr("y", ([, c]) => c[1])
    .attr("text-anchor", "middle")
    .attr("class", "map-label")
    .text(([cluster]) => temaPorCluster.get(cluster).category);