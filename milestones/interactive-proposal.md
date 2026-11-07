# Maria Fernanda Muñoz

## Description

There are legal precedents in Mexico called tesis that contain extremely
rich legal content. They are normally the main reference point for lawyers and
court clerks when drafting legal documents. This means that finding the most
appropriate tesis for a specific case is crucial. I want to use a clustering 
visualization with two main goals:
1. Allow people to explore the main topics that classify tesis 
(for example, contracts, divorce, income tax, etc.) and therefore start a 
classification pipeline for existing tesis and new tesis that get periodically
incorporated into the system. 
2. Identify the closest tesis to a chosen one (nearest neighbors). That is, if you select or look for a tesis you already know, for the visualization to show you the radius of those tesis surrounding the chosen one (with the idea that this might mean for a lawyer that those tesis are worth looking as well for their case drafting.)


## Technical Plan re: Option A/B/C/D

I'm between options A or B. 

**Option A**

If I were to choose option A, the idea is to use D3 to create one large interactive. 
The only issue that I have with this is whether clustering is a good visualization
for this kind of library. 

The idea would be to have the csv with the topics already tagged and the main
metadata of the tesis. Using the vectors of the embeddings I would locate the
points in the plot and use color-coding for the different topics. 

For the nearest-neighbor search, I'm not sure if creating a function in JavaScript
is enough (or possible) for the interactive part to include the selection and 
search of the closest tesis to the chosen one. 

I think that if D3 is suitable for this kind of interactivity, then I would be
able to allow zooms into the topics and the specific selection of tesis given 
the mapped clusters. 

**Option B**

I was also considering doing three interactive visualizations that don't
necessarily require the search component, but rather focus on the changes in 
topics over time. This would include visualizations done in Altair regarding the
clusterings and include specific tooltips and filterings (like epoch, justice, etc.)
so a person can see different clusters depending on the chosen filter.


Some pieces of inspiration:

[Connected papers](https://www.connectedpapers.com/main/0b4c513b66754d5e7c700508629e2d28b1061609/Science-mapping-software-tools:-Review,-analysis,-and-cooperative-study-among-tools/graph): this website contains 
examples of a graph (I know that in this case I'm not actually creating a graph
because I'm not connecting the tesis), but I thought that this visualization was
a good reference point in terms of the selection of a specific node and accessing
its metadata/contents. 

[Embedding atlas](https://apple.github.io/embedding-atlas/examples/app/#?data=example%3A%2F%2FSuperGPQA&settings=VYpBCsAgDAT_smdfkM8UrMFa0FiNoIh_L97a28wwE8pdQXgaVw2SYMDRsnMhedBELnxKzE3Zbe0g5CI3n3s-OgzGPw0YJA7-slIq6MNrrRc&state=rVhtc9s2Ev4rGGQ8rW9Ahe-kKNszbdq0uWuuTdzeW53JQCQoo6EIhgBtqaq-37eb-3T_737JDUCQ4qs1k54_WNICu_vsLh5ggQN8ICWnLIcRNBe2vzAhgvE9LgWH0QFa8p_YFwRGkGzXJElovoEICioyKfu6I0uwwHL6DkawKNkvJBaU5e93EMF9X7SXFshOwAh-rAiXMukVC7JhpZybUB7TIqM5gccjgrY0G-My-ZFsiwwL6fkqoQ8gzjDn13fwIzbk8B0EXOwzcn0HC6xgRcByix2w_GK3AgnlRYb3EUgzslup_0ZCyxpUBGKWVdt8BTa4iIBlSo2YZayMwAMuPzeMj9iQoC9XYI3jD5uSVXnSGVtvLlcgZbkwUryl2T4CBi6KjBh8zwXZIvBlRvMPr3F8q36_ZLlA4LNbsmEE_PTqMwQ4zrnBSUlTbYfTX0kELEcikbkw7gnd3IsIWAtvdQdv7nIArlTA6isAC50HcKh_A6CRRUCUOOcFLkkuVr1BGVIEnpmpFdi4P7StBEki8Mx3Azdc98dkhZThZ4SkdpquOmJt0nWcMB6YTCnJEq0Xp6TVq-UNFhK4S7OvyKt1rZbi1GvVpFQrBcS2Y9JXIpjva60kTmMSrDpirWb5vue4g7iphpiSdBk7q5NUK4Wem5gDX_e4bLWITexVR6zVlktrbQ3yGONM5zFN04Akq464UcOOa9l9NVYIrRWmOI1XHSkrE1LK_NokTM3OiDbnOK7leX1zGRGClLouXT090FQ08Dx_OQiAlZJBE2luRxpElo8dFw9Gmzq4nmMn06a76CZt9FGm6k-bOvaZEVH--SLB5Qfwh8sBSxptK_XS5TQRli521uEcERzLJqE1QYQ4SOyUzBLBDB3HdaeI4AckHGJpieCszcB3x0RIwrU79HYigs7zmAihT1IczxDBtW3T9MdESBPih3iOCK5nYhNPECGNsYe9OSK4juWawQQRUpIEGM8QwSL20llPEUEv-BER4nXiEWueCD29_hKbUu0RwfRsYvlzRLDt2PPINBHW6zRIzPNEmLTRR6lBTBJBfVnjZEPA4XQw0lydM_X5iDO6yQ0qyJZHICa5IKU-HF15IrUnrF3sQCgldXxGiRNa8Qgsl0sp7R5lVit41EeZb5qjw81dgcd7KojBCxyTCOTsscTFajKELRG4G0HnaJdKEahVFWzVBExGNWW56UzAoReCOwrBlSHMdApThlkhzfIZ1HMNieoC5s2Nrc2Xz58p31RXU_PrsiluBKxiBzjLaDKYo4YvR4vAn2qjGhJejkrveE8FuTgtdXCYxnti4QnL0H2fj5djfF1KXg6q7clqT0GsuSdXS0Z2ETCBCXAl2Ao80kTcR7oHbUPtd6TnifdLxQVN90bMckFycRoYJNydLWW7e0xE3Nk4hgEHMuAuA8ynV2K3SL28PFmvp8BN7G4z1JJDbQWsPmx7DnbKmBjTZ5RvtRkZayIeCcmfolfYoZchWLNf6jopgSRRgvk9mWPRaNMc5kS1JDNZqCqaNLtWcxepqLFlOVNBIHD78jXLmfGWbKoMlwi0Q9rg1fPTteJwATDndJODOv8cXIM7-AX6Er1AX6Gv0Uv0DfoWvUJ_RH9C36HX6M_oe_QDeoPeolv0I_oJ_QX9Ff0N_R394w6C3wAvMioicAfRHQQXtbPBTU5u6fp2I-83Bc67o-rM6lz0JleVbsom1lLbl13KG9RBlV1fNcHxePVcuvtdrpvGbsL3qbdrnCvJ_8dv3RdOeG1aw8Ynr9aTbg8XgKYgoWlK4yoTe3At6yxbRFWpT0OlG88JWG3vqXD99z__AlKiER0uAMn4BJwtTZKM_A5AdUs7gafpals4tatzgO7rZ4dPhaOb5Qk8bb_cApKSDpw8oalmUFM8yt_LfrnKsGoJPhWUbsWnduKmG69B_fPfoONvGtvV84Q-3EzxvGmw6mXZtltyWc6p6Nap3R0OFyBlJWCFADQHTWN1cRzuWeC62bx-TlmZMVYsaJ6QnflOJmnSSZ3RRv0a4Jw_kvK9Flwcwelg6kYMb0Y5r1XqKLV6S73RZJnceqoM6jRPpaR2JCM-l1t5pvX30JsX-kyuA4nky1HJ8k27FM51STWqfhoUPmXm5uktTB5JtQF1OP0GeEZla28iEPY3oiam-lM-C6oumMPoZyh1Ieq-GeqSQwRrYO0XjVA-S57eEhFUOx9EsNkE1XjDaIhgn0HwHYIF3pBb-iuBkW2e3j3faAjSs34epTkXOI-JFD1Q8viaJVIsT2UOjwg6nafUmFW5MIqMic5bag9o85haoxy9iLrnjLXRDezUn9KEd85EN0cDK-2QNOSfD6yT4XFg7aA0FpwzNqjQ2OBgwlFaVQ_atwILcnrVljUqWCn0k7W7sJdesFwGjm2boe3Z6tU6WCwdx_atMLAcJwiXFoI8xhKIuTCXS88NHDcIHNO3XE95yvCeVeO3c9nsrRkuZTJzvJWi26og5Tc_vPkCfNUZVEhfJWq5W1A-fcuVIwsuKyaTLXP0DsG82r5ljxxGlq9-vGhoYrsIbkqaKAy2u7NUfYoMx2RL8g60HYxMFaSJoLqjwMiyEaxvKNJu8_K-q530ZoaDiU4z0R5MdE8T3Wbhnua5c_O8_rxwbp7fnyc_xhPtZmF1Jk56to_qrynj93LnqyvxDsG4KuXz-XdqCEaqPPXmdCu3UJnY4_F_): this is a clustering library. I think that
the visualization displays a general idea of what I want to do with legal topics. I also found interesting the filters that they added and that automatically update
the clustering map to only display those components related to the filter. 


## Mockup

My idea is for the user to see in the main page all of the tesis in a general 
visualization (map) with color-coded topics (in the image I'm using colors but epochs, but I believe it would be more valuable to have topic classification 
and not a temporal categorization). 

A person will be able to zoom in and out on the map (feature 1), select
a tesis of interest (feature 2), and after reading its contents, click on
'see similar tesis' to get the surrounding points closer to the originally
chosen one, which will be highlighted in the map and that will be 
listed as well for exploration (feature 3). 

![Mockup](proposal/mockup.svg)


## Data Sources

I would like to continue using the database that I have been building in the past
year. This Postgres database currently has Supreme Court rulings, tesis (i.e. legal
precedents), and I am currently working on integrating the information regarding
lower federal courts. 

For the interactive proposal, I would like to take advantage of the embeddings
that I have created for tesis. These embeddings can help me create visual clusters
of the tesis and manually identify the most salient legal topics. 


### Data Source 1: Mexican Supreme Court Tesis

URL: N/A (local database)

Size: 311,773 rows, 23 columns

Tesis are legal criteria or precedents emitted both by the Mexican Supreme Court
and some lower federal courts (called Plenos Regionales and Tribunales Colegiados
de Circuito). This information represents an exerpt from a ruling for which the
judges considered it contained a relevant enough reasoning (tesis can be binding 
--known as jurisprudencia-- or non-binding). 

Because tesis usually consist of a title and a 
brief description (no more than three paragraphs) of the reasoning, I have been
able to create embeddings on their text, which I think could be a valuable
source for the interactive deliverable. 

### Data Source 2: Mexican Supreme Court Rulings

URL: N/A (local database)

Size: 105,898 rows, 25 columns

Beyond the general metadata of the rulings, I have extracted fields related
to their content and the main decision through an LLM pipeline. I could also
embed the content of the 'title' field that I added which could also help me do
clustering on rulings and not only tesis. I also added another field regarding 
legal references, so this could also be helpful if I decide to create a graph
instead of a cluster visualization. 
