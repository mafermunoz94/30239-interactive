### Use of AI 

The general structure of the data loading, map and point selection, as well as the mouse over and clicks were done by me manually (contents of data.js, map.js and tesis.js). I also created the main design of the page and the sections that integrate it (mainly two asides and the map). 

However, because I thought this structure lacked a lot of context for users to be able to take full advantage of the points' data and their categorization, I used Claude to add more helpful and visually appealing functionalities, namely the topics panel on the left and the functions that activate when a specific category (or sub-category) is selected. 

Here are the main parts where I used AI: 

**i18n.js**

I was not sure how to convert the whole page from Spanish to English and to standarize all the transaltions. The whole structure of this js file was done using Claude. The main idea is to reload the page according to the selected language by the user and update all of the sections' texts accordingly. 

**data.js** 

Modifying the shades of a category color (lines 71-122): in this part, I used Claude to modify the colors of the sub-categories contained within a category. Although the initial idea was to modify the shade according to the density of the category, distance was a better choice, as it avoided having two very similar colors together. 

being able to modify the shades of the
clusters within the categories and condition the level of shade by the distance between these clusters.

**map.js** 

In lines 47-49 used Claude to understand how to modify the tooltip and provide a specific component of the tesis' metadata. 

There was one issue where at the edges of the map I was getting a "buzzing" sensation. In lines 60-67, it added the moveTooltip to avoid overflowing (function moveTooltip). 

The function painPoints (line 73) was significantly modified because it created the four possible scenarios of a selected category or item and how the other components needed to be 'grayed-out'. 

When drawing the links between a selected tesis and the top 10 nearest neighbors, they sometimes overlapped which generated visual clutter. To solve this, lines 243-273 were added (they slightly modify the location of the points that are overalpping so you can separate them more clearly). 

**topics.js**

The renderTopics function (lines 35-106) was greatly modified and improved by helping me understand how to create the list of subcategories as well as the updates on the map when selecting categories. 

The helper functions like clickCategory, clickTag, backToCategory, etc, were also created using AI by defining the process that I wanted as a user, namely selecting a category or sub-category and being redirected in the map to that section, using colors to guide me through the changes. 

**tesis.js**

Although I initially wrote the drawSimilar function (lines 24-56), Claude modified it and improved it by integrating the similarLines and similarDots from map.js. 


**style.css** 

When I had the basic colors and selection for the main sections, I then ran this file into Claude code for it to reformat and eliminate contradictions or duplicates, as well as add attributes that would help keep the elements' location and size in check. 

I also used Claude (but chat not code) to understand how to create the "pop up" window that welcomes the user and creates two "steps" for them to read before exploring the map. Once I understood it, I implemented it and Claude code modified any remaining bug or inconsistency for the page to work. 

**The structure of the .js files was mostly inspired on visualcinnamon.com's way of organizing her code. [See this page as an example.](https://royalconstellations.visualcinnamon.com/)**