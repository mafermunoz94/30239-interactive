# What does Mexico's Supreme Court talk about?


Maria Fernanda Muñoz

## Description

One of the biggest challenges when exploring judicial information is how to get to a relevant source.
The amount of information one can find goes beyond what a human can manually process. This means that search
engines and data portals are crucial at providing users the correct information when they query. 

Mexican lawyers rely on one key source: tesis and jurisprudencia. These can be understood as relevant legal criteria, which can either be binding (jurisprudencia) or guiding (tesis) that help both lawyers and judges support their arguments and learn about the most recent legal tendencies regarding a specific topic. 

This visualization is an attempt at providing another way of accessing this source: through semantic similarity. This map shows the tesis emitted by the Supreme Court between 2011 and 2026, clustered by ten main categories. This maps aims to provide lawyers with a tool to explore a specific topic and have the necessary resources to continue exploring it and its relation to other topics in order to have a greater picture of a specific legal concept and how it has been developed by this constitutional court. 


### Elements of the visualization

1. **Introduction**

Because it is a very specialized topic that not many people are familiar with, the page provides an introductory paragraph explaining the basic notion of a tesis, along with three examples to get them started in their exploration. 

![Intro](data/img/intro.png)

2. **Left bar: topics and subtopics**

The bar on the left corresponds to the main navigation tool for the map. Because tesis are clustered in topics and sub-topics, the users can select them and identify the tesis contained within each group. This tool bar updates the map view to contextualize the user on where they are located on the map. 

![General view](data/img/general_view.png)

3. **Map:**

The map displays the main categories in an (x,y) visualization. This map was created by creating embeddings from the text of the tesis (both title and main text) and then performed dimensionality reduction using UMAP and HDBSCAN to project them on a 2-dimensional space.  

Each node in the map is a tesis that you can identify as belonging to a specific topic by its color and know its content by either hovering over it (where you see the title) or by clicking on the tesis and accessing its full content. 

![Topic view](data/img/topic.png)

4. **Right bar: details on a selected tesis**

When you select a tesis the right side bar will display its full content, including its metadata and a link to the original source (Supreme Court's Semanario Judicial de la Federación page). 

Tesis are structured such that the title (robro) provides the general idea while the full texts develops the legal reasoning behind that idea. I decided to display the full text because lawyers constantly refer to this content to have the full legal rationale behind an idea. 

Metadata is also relevant because it helps the user determine whether the tesis is binding or guiding (jurisprudencia vs. aislada), the sitting justice who emitted the tesis, and the year/epoch it was emitted. 

![Topic view](data/img/tesis_detail.png)

When a tesis is selected, the user also has the option to identify the 10 most semantically similar tesis. This similarity was calculated using the main embedding (which consists of a 1024 dimension vector), this is why some tesis that are most semantically similar do not necessarily lie in the closest radius. 

Although this might seem strange at first, it is an extremely valuable functionality that allows the user to jump with semantic logic from one category to another and identify how legal concepts bind topics and subjects together. 

![Topic view](data/img/tesis_similar.png)


## Data Sources

The visualization was created using data retrieved from the Mexican Supreme Court's API. The original dataset contains over 300,000 tesis (which includes tesis emitted since 1917 and tesis emitted by other lower courts). I decided to narrow down the scope to tesis emitted solely by the Supreme Court and those belonging to the last four epochs (Tenth-Twelfth, between 2011 and 2026). 

Access to API information can be found [here.](https://bicentenario.scjn.gob.mx/repositorio-scjn/sjf?fuente=Tesis&tab=3)

