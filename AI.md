I used Claude throughout my code.

The basic structure of the map and point selection, as well as the mouse over and clicks were done by me by hand.
However, this was not visually enough for me so I used AI to add more visually appealling functionalities. 

The structure of the .js files was mostly inspired on visual_cinnamon's structure. 

1. i18n.js: I was not sure how to convert the whole page from Spanish to English and to standarize all the transaltions. The whole structure of this js file was done using Claude. 


2. data.js 

Modifying the shades of a category color (lines 71-120): being able to modify the shades of the
clusters within the categories and condition the level of shade by the distance between these clusters.

3. map.js 

In lines 47-49 used Claude to understand how to modify the tooltip and provide a specific 
component of the tesis' metadata in a helpful distrute 

There was one issue where at the edges of the map I was getting a "buzzing" sensation.
Added the moveTooltip to avoid overflowing (function moveTooltip) 