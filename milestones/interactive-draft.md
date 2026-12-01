# Mapping Mexico's Supreme Court precedents


Maria Muñoz

## Goal

My goal consists on visually mapping semantic similarity of all the precedents emitted by 
Mexico's Supreme Court. I would like people to visually identify recurring topics/categories
that the Supreme Court has ruled on in recent years. I also want this visualization to be a helpful tool
for users to drill down on specific topics and explore what the Supreme Court has said around the selected tesis
and help them identify precedents that could be of interest to them. 

I opted for Option A from my proposal and have been using my embeddings and the 2-d mapping 
from the dimensionality reduction methods to display the tesis (precedents). 


## Data Challenges

I haven't ran into data challenges. However, I would like to discuss one part of my process. 

Right now, I did not include the full content of the tesis in my first json file because it would 
become significantly larger. I decided for the points to keep the (x,y) coordinates as well as basic metadata and I created individual json files for each of the tesis that would be read once the tesis
is selected. I just wanted to confirm that this is the best approach. 

## Walk Through

**Before you start**
Please download the data folder from this link: https://drive.google.com/drive/folders/1gJo16hhdh999U54_XLcMlutUIwUFE5cT?usp=sharing. This folder should be saved in the main directory. It contains the json files used to load the data into the visualization. 

To run the visualization: `uv run python -m http.server 8000`

Walkthrough: 

1. Introduction: the user should read the introductory paragraphs to understand the general concept of tesis and their
relevance in the Mexican Justice System. 
2. Look at the main labels: these are the main color references and tell you the main topic categories of the tesis. If you are interested in human rights, look for tesis that have the color blue (derechos humanos).
3. Click on a node. And see the details on the right. These details contain the title of the tesis, its metadata and full content. It also includes a link to the original source (Semanario Judicial de la Federacion). 
4. Zoom into the selected node and choose other surrounding nodes to compare the content. 
5. You can reset the visualization to start over and look at other topics. 

Missing components:
- I will translate all of the content of tesis to English so they are understandable and explorable by English-speaking users. 
- I haven't implemented the see similar tesis which would run the nearest neighbors algorithm. 
- Overall page design: I'm still missing a lot of the design components surrounding the visualization. 


## Questions

1. I created two levels of categorization because I have around 55 semantic clusters.
I decided to group those clusters into broader categories so I could keep only 10 different color keys in the graph and not saturate the user. However, I think that the second level gets a little lost right now. This category is displayed when the tesis is hovered over and also when it is selected, but I don't think it's intuitive right now. Do you have any suggestions as to how to display those two levels?

2. I have a 'noise' category that is currently in grey. It refers to data that wasn't categorized into the main clusters. It represents around 20% of the data (from what I read this is okay and does not mean that it is a faulty algorithm). I did not want to remove the un-categorized tesis because they are still relevant legal content. I wanted to confirm whether using grey in comparison to other more lively colors helps clarify where the focus should be or if it makes the graph more confusing. 