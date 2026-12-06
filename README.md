# What does Mexico's Supreme Court talk about?


Maria Fernanda Muñoz

## Description

One of the biggest challenges when exploring judicial information is how to get to a relevant source.
The amount of information one can find goes beyond what a human can manually process. This means that search
engines and data portals are crucial at providing users the correct information when they query. 

Mexican lawyers rely on one key source: tesis and jurisprudencia. These can be understood as relevant legal criteria, which can either be binding (jurisprudencia) or guiding (tesis) that help both lawyers and court support their arguments and learn about the most recent legal tendencies regarding a specific topic. 

This visualization is an attempt at providing users the whole picture of the most recent tesis emitted by the Supreme Court. The idea is to provide a semantic map, meaning, a grouping of tesis by how similar they are in content, with the intent of providing lawyers another way of exploring and navigating the universe: beyond simple keyword search, a possible way of finding relevant tesis beyond the one they had thought about. 




### Elements

This visualization has the following components: 

1. **Introduction**

Because it is a very specialized topic that not many people might be familiar with, when the user loads the page they are provided with the basic notion of what a tesis is and how the map is representing them.

I also picked some interesting tesis per category that the user can start with 

2. **Left bar: topics and subtopics**

This is the starting point of the map. Tesis were grouped by 10 main topic categories and one remainder category (no topic). Within these main topics, there are subtopics. Within those subtopics, you can find the list of tesis that are contained within that category. 


3. **Map:**

The map displays the main categories in an (x,y) visualization. This map was created by embedding the text of the tesis (both rubro (title) and main text) and then performed dimensionality reduction using UMAP and HDBSCAN. 

Each node in the map is a tesis that you can identify as belonging to a specific topic by its color and know its content by either hovering over it or by 


4. **Right bar: details on a selected tesis**

When you select a tesis the right side bar will display its full contents. 

By clicking on the title, the page redirects you to the Supreme Court's Semanario Judicial de la Federación page where the tesis are published, and you get to the tesis page. 

You can then read the content. 

And select see similar tesis which provides a list of the 10 most similar tesis to the one selected. This similarity was calculated using the main embedding (which consists of a 1024 dimension vector), this is why some tesis that are most semantically similar do not necessarily lie in the closest radius. Although this might seem strange at first, it is an extremely valuable functionality that allows the user to jump with semantic logic from one category to another. 




## Data Sources

The visualization was created using data retrieved from the Mexican Supreme Court's API. The original dataset contains over 300,000 tesis (which includes tesis emitted since 1917 and tesis emitted by other lower courts). I decided to narrow down the scope to tesis emitted solely by the Supreme Court and those belonging to the last four epochs (Tenth-Twelfth, between 2011 and 2026). 

Access to API information can be found [here.](https://bicentenario.scjn.gob.mx/repositorio-scjn/sjf?fuente=Tesis&tab=3)

