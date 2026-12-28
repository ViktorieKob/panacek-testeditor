"use strict";
const armMask=document.createElement("canvas");
const garmentNames={cap:"Kšiltovka",shirt:"Tričko",pants:"Džíny",boots:"Tenisky",scarf:"Šála"};
const worn=new Set(Object.keys(garmentNames));
// One entry per cut. Variants inherit the cut and may replace the atlas,
// fit parameters or palette without copying a pose or a timeline.
const garmentCuts={
 cap:{slot:"hat",atlas:"cap",views:{back:[4,218,191,148,-134,-54,268,168],side:[0,38,202,132,-126,-65,318,174],front:[208,35,187,140,-136,-68,272,174]}},
 shirt:{slot:"shirt",atlas:"cloth",drop:32,width:55,sleeve:44,cuff:24,
   views:{front:[8,24,190,158],back:[202,24,190,158],side:[56,48,90,124],ladder:[255,48,90,124],sleeve:[66,64,68,67],rearSleeve:[266,64,68,67]}},
 pants:{slot:"pants",atlas:"cloth",shoeOverlap:20},
 boots:{slot:"shoes",bend:1,upper:["#184050","#368889","#216374","#103042"],trim:["#284959","#162e45","#0a2232"],accent:["#ffdf86","#efa334","#b6591c"]},
 watch:{slot:"wrist",atlas:null},
 scarf:{slot:"neck",atlas:"scarf",sway:1,views:{back:[204,214,190,103,-67,-24,134,59],side:[0,214,198,181,-81,-25,146,115],front:[0,214,198,181,-70,-25,140,121]}}
};
// IDs are stable and independent of the label, outfit preset and shared atlas.
// For accessories, each independently wearable body position has its own part/slot.
const meadow={
 cap:{name:"Žabí kulich",atlas:"meadow",frog:true},
 shirt:{name:"Mikina",atlas:"meadow",long:true,width:57,drop:27},
 pants:{name:"Kraťasy",atlas:"meadow",short:true},
 boots:{name:"Polobotky",low:true,bend:1.04,upper:["#ba3936","#f37650","#cb342c","#702031"],trim:["#a52b30","#7c1c26","#511a25"],accent:["#fff7cc","#ffd990","#d88933"]},
 scarf:{name:"Motýlek",atlas:"meadow",bow:true}
};
const wardrobeCategories=[
 ["head","Hlava"],["top","Vrchní díl"],["bottom","Spodní díl"],["shoes","Obuv"],["accessories","Doplňky"]
];
const wardrobeSlots={hat:"Hlava",shirt:"Trup",pants:"Nohy",shoes:"Chodidla",neck:"Krk",wrist:"Zápěstí",face:"Obličej",back:"Záda"};
const stripePalette={labels:["Tmavé pruhy a lem","Světlé pruhy"],defaults:["#a4232a","#e6d3b2"],mask:"stripes",maxY:.49};
const wizardPalette={labels:["Látka a krempa","Hvězdy, měsíc a prošití"],defaults:["#34366e","#dfa549"],mask:"wizard-hat"};
const duckPalette={labels:["Peří","Zobáček"],defaults:["#f3bf3b","#da7525"],mask:"duck-hat"};
const headphonesPalette={labels:["Most","Náušníky"],defaults:["#285660","#285660"],mask:"headphones"};
const conePalette={labels:["Kužel a základna","Reflexní pruh"],defaults:["#ed6422","#f4d395"],mask:"traffic-cone"};
const bunnyPalette={labels:["Vnější strana","Vnitřní strana"],defaults:["#e1c5a1","#ce8b82"],mask:"bunny-ears"};
const antennaPalette={labels:["Tykadla","Bambulky"],defaults:["#137d81","#d82e6a"],mask:"antennae"};
const feltHatPalette={labels:["Korpus a krempa","Stuha"],defaults:["#24595f","#c64b3a"],mask:"felt-hat"};
const crownPalette={labels:["Kov","Drahokamy"],defaults:["#d7a64e","#236cc1"],mask:"crown"};
// Each palette covers a distinct, meaningful material/trim group. The original
// unmodified swatches are metadata, not replacements of the painted pixels.
const capPalette={labels:["Látka","Prošití a přezka"],defaults:["#a52b2e","#d7a259"],mask:"cap-classic"};
const frogPalette={labels:["Pletenina","Ohrnutý lem"],defaults:["#6c8b24","#60791e"],mask:"frog",maxY:.31};
const sunPalette={labels:["Pletenina","Sluníčko, manžety a lem"],defaults:["#e1a91a","#e6bd68"],mask:"sun"};
const denimPalette={labels:["Džínovina","Prošití a knoflík"],defaults:["#49698b","#d8a56a"],mask:"denim"};
const shortsPalette={labels:["Látka","Prošití a knoflík"],defaults:["#164d42","#c8aa79"],mask:"shorts"};
// The three new styles reuse the same pelvis/thigh cut and all existing poses.
// Local paintings already used by the wardrobe supply the native material,
// waist, front panel and hem; only the long style adds length to the leg art.
const shortStylePalettes={
 long:{...shortsPalette,defaults:["#967751","#e1c397"],sourceDefaults:shortsPalette.defaults},
 sport:{labels:["Teplákovina","Lemy, šňůrky a prošití"],defaults:["#49576e","#c59955"],mask:"bottom-classic"},
 denim:{...denimPalette}
};
const shortStyleFits={
 long:{...meadow.pants,shortLength:.96,frontExtension:17,shortsArt:{
  material:[450,863,339,340],front:[838,880,412,331],under:[480,930,120,160],waist:[895,916,116,43],seam:"#e1c397",cuffLight:"#cbb79455",cuffDark:"#a4947b35"
 }},
 sport:{...meadow.pants,atlas:"bottom-classic-v49",shortsArt:{
  material:[264,466,43,112],front:[107,55,371,240],under:[264,466,43,112],waist:[224,74,134,25],rearWaist:[1210,74,122,22],cuffLight:"#7f8a9e44",cuffDark:"#61718b25",seam:"#c59955",sideDetail:[748,116,94,105],rearDetail:[1294,143,70,94]
 }},
 denim:{...meadow.pants,atlas:"cloth",shortLength:.80,frontExtension:6,shortsArt:{
  material:[156,917,73,125],front:[24,633,581,571],frontMask:true,waist:[247,655,85,40],rearWaist:[815,658,90,42],cuff:[96,1140,120,27],seam:"#d8a56a",rearDetail:[737,771,152,145]
 }}
};
const highShoePalette={labels:["Svršek boty","Ozdoby a tkaničky"],defaults:["#368889","#efa334"],procedural:true};
const lowShoePalette={labels:["Svršek boty","Ozdoby a tkaničky"],defaults:["#cb342c","#ffd990"],procedural:true};
// Each style is a different hand-drawn shoe shell on the same foot track.
// No new physics, equipment effects or motion timelines.
const shoeStylePalettes={
 slide:{labels:["Pásek pantofle","Podrážka"],defaults:["#3a8b7c","#d7ac66"],procedural:true},
 flip:{labels:["Řemínky","Podrážka"],defaults:["#596eb2","#df9476"],procedural:true},
 ice:{labels:["Kožený svršek","Lem a šněrování"],defaults:["#e2e8e8","#4c8299"],procedural:true},
 roller:{labels:["Kožený svršek","Kolečka a tkaničky"],defaults:["#8166ae","#e5b459"],procedural:true},
 rubber:{labels:["Guma holínky","Lem a podrážka"],defaults:["#d6a53c","#526b5c"],procedural:true}
};
const shoeStyleFits={
 slide:{style:"slide",open:true,bend:0,upper:["#18594e","#3a8b7c","#65b7a0","#28695f"],trim:["#26685d","#18594e","#12453d"],accent:["#f3d9a1","#d7ac66","#936a3e"]},
 flip:{style:"flip",open:true,bend:0,upper:["#354778","#596eb2","#8ea4d9","#324a85"],trim:["#384b85","#26376a","#1c2a52"],accent:["#f4c4a0","#df9476","#a95d44"]},
 ice:{style:"ice",rigid:true,bend:0,upper:["#a8b5bd","#e2e8e8","#fffdf2","#bccbd0"],trim:["#9ca8b0","#74848f","#52626d"],accent:["#a8c9d5","#4c8299","#365a72"]},
 roller:{style:"roller",rigid:true,bend:0,upper:["#493268","#8166ae","#b7a3d8","#5b458a"],trim:["#695091","#483568","#36264e"],accent:["#ffdb8d","#e5b459","#a47437"]},
 rubber:{style:"rubber",tall:true,bend:.55,upper:["#9a681e","#d6a53c","#f6d46f","#aa7928"],trim:["#bd9036","#9f6b20","#745219"],accent:["#8b9b81","#526b5c","#354b40"]}
};
const scarfPalette={labels:["Pletenina","Horní ovinutí a třásně"],defaults:["#d58f16","#e2a72b"],mask:"scarf"};
const bowPalette={labels:["Látka","Prošití"],defaults:["#a71930","#eac393"],mask:"bow",maxY:.66};
const necklacePalette={labels:["Kov řetízku","Přívěsek"],defaults:["#d2a554","#287c87"],procedural:true};
const watchPalette={labels:["Řemínek","Ciferník"],defaults:["#78533f","#e2d5b3"],procedural:true};
const paintedBottomSpecs={"classic":{"atlas":"bottom-classic-v49","paintedBottom":true,"shoeOverlap":18,"hipRadius":32,"kneeRadius":28,"calfRadius":25,"cuffRadius":23,"seatFront":65,"seatSide":52,"seatDrop":51,"panels":{"seats":{"front":[107,55,371,240],"side":[656,56,223,239],"back":[1055,56,379,240]},"legs":{"front":[201,354,188,627],"side":[682,354,153,625],"back":[1141,353,192,626]},"rows":{"front":[[210,354,172,26],[203,380,186,26],[201,406,188,26],[201,432,188,26],[201,458,188,27],[202,485,185,26],[203,511,182,26],[205,537,176,26],[208,563,170,26],[212,589,163,26],[212,615,159,26],[209,641,157,27],[208,668,156,26],[210,694,153,26],[211,720,152,26],[212,746,149,26],[213,772,145,26],[214,798,140,26],[215,824,136,26],[217,850,133,26],[221,876,127,27],[228,903,114,26],[239,929,94,26],[242,955,88,26]],"side":[[698,354,131,26],[688,380,147,26],[682,406,152,26],[682,432,151,26],[682,458,151,26],[685,484,148,26],[693,510,139,26],[697,536,134,26],[695,562,135,26],[691,588,138,26],[690,614,138,26],[690,640,137,26],[694,666,130,27],[696,693,122,26],[689,719,125,26],[686,745,129,26],[687,771,131,26],[689,797,129,26],[692,823,123,26],[695,849,118,26],[697,875,116,26],[703,901,104,26],[713,927,85,26],[715,953,80,26]],"back":[[1153,353,172,26],[1145,379,186,26],[1143,405,190,26],[1142,431,191,26],[1142,457,191,26],[1144,483,189,26],[1146,509,186,27],[1148,536,181,26],[1151,562,176,26],[1155,588,168,26],[1158,614,162,26],[1159,640,164,26],[1161,666,163,26],[1161,692,160,26],[1161,718,159,26],[1163,744,155,26],[1166,770,150,26],[1168,796,146,27],[1170,823,142,26],[1171,849,139,26],[1174,875,132,26],[1181,901,120,26],[1191,927,98,26],[1196,953,88,26]]},"materials":{"front":[264,466,43,112],"side":[734,466,35,112],"back":[1206,465,44,112]}}},"loose":{"atlas":"bottom-loose-v49","paintedBottom":true,"shoeOverlap":17,"hipRadius":37,"kneeRadius":35,"calfRadius":34,"cuffRadius":26,"seatFront":72,"seatSide":57,"seatDrop":53,"panels":{"seats":{"front":[85,35,391,251],"side":[633,36,240,250],"back":[1057,35,385,251]},"legs":{"front":[146,327,268,665],"side":[648,325,213,668],"back":[1112,327,270,664]},"rows":{"front":[[178,327,217,28],[171,355,229,27],[165,382,239,28],[161,410,245,28],[161,438,244,28],[156,466,248,27],[152,493,255,28],[152,521,256,28],[155,549,254,27],[154,576,257,28],[149,604,261,28],[146,632,262,27],[146,659,260,28],[148,687,261,28],[150,715,261,28],[150,743,259,27],[147,770,262,28],[149,798,262,28],[146,826,268,27],[147,853,264,28],[160,881,240,28],[172,909,216,28],[175,937,209,27],[179,964,201,28]],"side":[[688,325,148,28],[672,353,174,28],[660,381,187,28],[654,409,195,27],[655,436,198,28],[661,464,195,28],[664,492,194,28],[664,520,194,28],[664,548,194,27],[664,575,195,28],[659,603,200,28],[661,631,199,28],[658,659,203,28],[654,687,206,28],[655,715,201,28],[654,743,198,27],[656,770,198,28],[652,798,206,28],[648,826,213,28],[650,854,208,28],[659,882,188,27],[664,909,177,28],[668,937,169,28],[672,965,160,28]],"back":[[1137,327,220,28],[1131,355,233,27],[1127,382,242,28],[1126,410,246,28],[1128,438,247,27],[1124,465,253,28],[1123,493,253,28],[1122,521,254,27],[1121,548,256,28],[1123,576,254,28],[1124,604,252,27],[1124,631,253,28],[1124,659,257,28],[1123,687,259,27],[1119,714,263,28],[1119,742,261,28],[1118,770,259,27],[1114,797,265,28],[1112,825,270,28],[1115,853,262,27],[1126,880,240,28],[1140,908,213,28],[1144,936,205,27],[1147,963,199,28]]},"materials":{"front":[237,446,61,119],"side":[720,445,48,120],"back":[1203,446,62,119]}}},"leggings":{"atlas":"bottom-leggings-v49","paintedBottom":true,"shoeOverlap":23,"hipRadius":28,"kneeRadius":23,"calfRadius":22,"cuffRadius":21,"seatFront":61,"seatSide":50,"seatDrop":49,"panels":{"seats":{"front":[147,50,346,215],"side":[673,50,185,217],"back":[1042,50,347,215]},"legs":{"front":[227,338,187,645],"side":[687,336,158,647],"back":[1120,338,190,643]},"rows":{"front":[[229,338,183,27],[227,365,187,27],[227,392,187,27],[229,419,183,27],[232,446,177,26],[237,472,167,27],[242,499,157,27],[248,526,146,27],[254,553,135,27],[258,580,128,27],[261,607,121,27],[263,634,117,26],[261,660,117,27],[258,687,121,27],[256,714,125,27],[256,741,124,27],[259,768,119,27],[263,795,112,27],[268,822,103,27],[272,849,96,27],[275,876,90,26],[277,902,86,27],[279,929,83,27],[280,956,82,27]],"side":[[703,336,142,27],[692,363,152,27],[687,390,155,27],[687,417,154,27],[692,444,147,27],[700,471,137,27],[705,498,129,27],[709,525,122,27],[713,552,115,27],[718,579,109,27],[721,606,106,27],[720,633,107,27],[714,660,105,26],[706,686,108,27],[699,713,110,27],[696,740,110,27],[696,767,108,27],[699,794,102,27],[704,821,94,27],[708,848,87,27],[712,875,81,27],[715,902,76,27],[717,929,74,27],[717,956,76,27]],"back":[[1123,338,185,27],[1120,365,190,27],[1120,392,190,26],[1121,418,188,27],[1123,445,183,27],[1127,472,174,27],[1131,499,165,27],[1136,526,154,26],[1140,552,145,27],[1144,579,136,27],[1149,606,127,27],[1153,633,121,27],[1154,660,120,26],[1152,686,125,27],[1151,713,128,27],[1150,740,129,27],[1152,767,124,26],[1155,793,117,27],[1159,820,108,27],[1162,847,101,27],[1165,874,94,27],[1168,901,88,26],[1170,927,85,27],[1171,954,84,27]]},"materials":{"front":[290,454,43,116],"side":[740,452,36,116],"back":[1184,453,43,115]}}}};
const paintedBottomPalettes={"classic":{"labels":["Teplákovina","Lemy, šňůrky a prošití"],"defaults":["#49576e","#c59955"],"mask":"bottom-classic"},"loose":{"labels":["Teplákovina","Lemy, šňůrky a prošití"],"defaults":["#b85c47","#e1c49b"],"mask":"bottom-loose"},"leggings":{"labels":["Pružná látka","Lem a prošití"],"defaults":["#245b5a","#c39039"],"mask":"bottom-leggings"}};
const paintedTopSpecs={
 "shirt-hoodie":{atlas:"top-hoodie-v45",sideAtlas:"top-hoodie-side-v48",long:true,paintedTop:true,hood:true,width:58,drop:31,upperRadius:26,elbowRadius:24,wristRadius:22,cuffLen:14,panels:{"front":[2,2,395,449],"side":[401,2,247,453],"back":[652,2,392,443],"sleeve":[1048,2,179,453],"hoodSide":[1231,2,297,271],"hoodBack":[1532,2,349,262],"cuff":[1086,405,105,50],"material":[1098,97,78,212]}},
 "shirt-blazer":{atlas:"top-blazer-v45",long:true,paintedTop:true,width:57,drop:32,upperRadius:25,elbowRadius:23,wristRadius:21,cuffLen:12,panels:{"front":[2,2,489,523],"side":[495,2,301,526],"back":[800,2,504,559],"sleeve":[1308,2,214,558],"cuff":[1335,470,158,90],"material":[1367,119,94,262]}},
 "shirt-wool-coat":{atlas:"top-coat-v45",long:true,paintedTop:true,coat:true,width:60,drop:3,coatLength:68,upperRadius:27,elbowRadius:25,wristRadius:23,cuffLen:14,panels:{"front":[2,2,410,607],"side":[416,2,273,605],"back":[693,2,427,608],"sleeve":[1124,2,184,583],"cuff":[1154,512,122,73],"material":[1175,124,80,274],"split":{"front":0.467,"side":0.465,"back":0.452},"coatUpper":{"front":[69,2,274,289],"side":[483,2,185,287],"back":[774,2,268,280]},"coatTail":{"front":[[71,280.0,270,27.42],[63,307.42,286,27.42],[55,334.83,302,27.42],[48,362.25,316,27.42],[41,389.67,330,27.42],[34,417.08,344,27.42],[28,444.5,357,27.42],[21,471.92,372,27.42],[14,499.33,385,27.42],[8,526.75,399,27.42],[4,554.17,406,27.42],[24,581.58,365,27.42]],"side":[[480,278.0,185,27.42],[471,305.42,198,27.42],[464,332.83,205,27.42],[457,360.25,208,27.42],[451,387.67,226,27.42],[445,415.08,232,27.42],[440,442.5,233,27.42],[435,469.92,241,27.42],[429,497.33,251,27.42],[424,524.75,259,27.42],[418,552.17,269,27.42],[418,579.58,269,27.42]],"back":[[775,271.0,265,28.25],[764,299.25,286,28.25],[755,327.5,303,28.25],[747,355.75,319,28.25],[738,384.0,336,28.25],[730,412.25,352,28.25],[723,440.5,367,28.25],[716,468.75,382,28.25],[708,497.0,397,28.25],[700,525.25,414,28.25],[696,553.5,421,28.25],[705,581.75,398,28.25]]}}},
 "shirt-long-cotton":{atlas:"top-cotton-v44",long:true,paintedTop:true,width:55,drop:30,upperRadius:24,elbowRadius:23,wristRadius:21,cuffLen:13,panels:{"front":[2,2,498,520],"side":[504,2,300,523],"back":[808,2,503,539],"sleeve":[1315,2,193,618],"cuff":[1345,567,123,53],"material":[1369,131,84,290]}},
 "shirt-knit-sweater":{atlas:"top-sweater-v44",long:true,paintedTop:true,width:57,drop:30,upperRadius:26,elbowRadius:24,wristRadius:22,cuffLen:15,panels:{"front":[2,2,536,514],"side":[542,2,358,511],"back":[904,2,547,547],"sleeve":[1455,2,221,546],"cuff":[1489,471,149,77],"material":[1516,116,97,256]}},
 "shirt-quilted-jacket":{atlas:"top-jacket-v44",long:true,paintedTop:true,width:59,drop:34,upperRadius:27,elbowRadius:25,wristRadius:23,cuffLen:14,panels:{"front":[2,2,479,526],"side":[485,2,289,528],"back":[778,2,491,563],"sleeve":[1273,2,210,567],"cuff":[1300,500,144,69],"material":[1331,121,92,266]}}
};
const paintedTopPalettes={
 hoodie:{labels:["Mikina a kapuce","Lemy a tkaničky"],defaults:["#78916c","#e5d0aa"],mask:"top-hoodie"},
 blazer:{labels:["Látka saka","Klopy a manžety"],defaults:["#273e58","#657a91"],mask:"top-blazer"},
 coat:{labels:["Vlněná látka","Límec a manžety"],defaults:["#a47750","#663044"],mask:"top-coat"},
 cotton:{labels:["Bavlna","Kontrastní lem a kapsa"],defaults:["#a13c49","#e5d1af"],mask:"top-cotton"},
 sweater:{labels:["Pletenina","Žebrovaný lem"],defaults:["#27615f","#d4a044"],mask:"top-sweater"},
 jacket:{labels:["Prošívaná látka","Límec a manžety"],defaults:["#b35b37","#26394e"],mask:"top-jacket"}
};
const wardrobeCatalog=[
 {id:"cap-classic",name:"Kšiltovka",category:"head",part:"cap",cut:"cap",slot:"hat",anchor:"head",layers:["head-front"],palette:capPalette,fit:{}},
 {id:"hat-frog",name:"Žabí kulich",category:"head",part:"cap",cut:"cap",slot:"hat",anchor:"head",layers:["head-front"],palette:frogPalette,fit:meadow.cap},
 {id:"crown-royal",name:"Korunka",category:"head",part:"cap",cut:"crown",slot:"hat",anchor:"head",layers:["head-front"],palette:crownPalette,fit:{atlas:"crown",crown:true,views:{
  front:[38,16,563,325,-100,-57,200,115],side:[749,16,420,326,-91,-57,182,115],back:[1317,16,566,325,-100,-57,200,115]
 }}},
 {id:"hat-felt",name:"Klobouk",category:"head",part:"cap",cut:"brimmed-hat",slot:"hat",anchor:"head",layers:["head-back","head-front"],palette:feltHatPalette,fit:{atlas:"felt-hat",brimmed:true,views:{
  front:[22,6,675,427,-143,-74,286,180],side:[741,10,677,420,-151,-74,296,180],back:[1459,8,681,424,-143,-74,286,180]
 }}},
 {id:"hat-wizard",name:"Kouzelnický klobouk",category:"head",part:"cap",cut:"brimmed-hat",slot:"hat",anchor:"head",layers:["head-back","head-front"],palette:wizardPalette,fit:{atlas:"wizard-hat",brimmed:true,extraTop:100,maskY:540,wizardBrim:true,views:{front:[8,11,603,518,-143,-151,286,246],side:[626,12,608,515,-153,-151,296,251],back:[1253,6,594,528,-143,-151,286,254]}}},
 {id:"hat-duck",name:"Kachnička",category:"head",part:"cap",cut:"perched-hat",slot:"hat",anchor:"head",layers:["head-front"],palette:duckPalette,fit:{atlas:"duck-hat",perched:true,extraTop:65,views:{front:[8,7,541,523,-96,-128,192,186],side:[563,6,545,525,-100,-128,204,196],back:[1123,8,538,521,-96,-128,192,186]}}},
 {id:"hat-antennae",name:"Tykadla",category:"head",part:"cap",cut:"antennae",slot:"hat",anchor:"head",layers:["head-back"],palette:antennaPalette,fit:{atlas:"antennae",antennae:true,extraTop:80,stems:[[24,9,233,609,0.6236],[301,8,244,612,0.3846],[580,8,249,611,0.5936],[852,6,270,615,0.347],[1152,7,234,614,0.7295],[1432,6,238,616,0.2339]]}},
 {id:"hat-headphones",name:"Sluchátka",category:"head",part:"cap",cut:"headphones",slot:"hat",anchor:"head",layers:["head-front"],palette:headphonesPalette,fit:{atlas:"headphones",headphones:true,extraTop:25,pieces:{arch:[2,2,725,443],edge:[2,450,129,312],outer:[150,450,217,312]}}},
 {id:"hat-traffic-cone",name:"Dopravní kužel",category:"head",part:"cap",cut:"cone",slot:"hat",anchor:"head",layers:["head-front"],palette:conePalette,fit:{atlas:"traffic-cone",perched:true,extraTop:135,views:{front:[2,2,723,705,-125,-179,250,244],side:[2,2,723,705,-125,-179,250,244],back:[2,2,723,705,-125,-179,250,244]}}},
 {id:"hat-bunny-ears",name:"Zaječí uši",category:"head",part:"cap",cut:"bunny-ears",slot:"hat",anchor:"head",layers:["head-back"],palette:bunnyPalette,fit:{atlas:"bunny-ears",bunnyEars:true,extraTop:100,ears:{front:[2,2,190,525,.50],side:[196,2,90,525,0.5861],back:[387,2,166,525,.47]}}},
 {id:"shirt-striped",name:"Pruhované tričko",category:"top",part:"shirt",cut:"shirt",slot:"shirt",anchor:"spine+arms",layers:["far-sleeve","torso","near-sleeve"],palette:stripePalette,fit:{}},
 {id:"shirt-sun",name:"Mikina se sluníčkem",category:"top",part:"shirt",cut:"shirt-long",slot:"shirt",anchor:"spine+arms",layers:["far-sleeve","torso","near-sleeve"],palette:sunPalette,fit:meadow.shirt},
 {id:"shirt-long-cotton",name:"Tričko s dlouhým rukávem",category:"top",part:"shirt",cut:"painted-long-top",slot:"shirt",anchor:"spine+arms",layers:["far-sleeve","torso","near-sleeve"],palette:paintedTopPalettes.cotton,fit:paintedTopSpecs["shirt-long-cotton"]},
 {id:"shirt-knit-sweater",name:"Pletený svetr",category:"top",part:"shirt",cut:"painted-long-top",slot:"shirt",anchor:"spine+arms",layers:["far-sleeve","torso","near-sleeve"],palette:paintedTopPalettes.sweater,fit:paintedTopSpecs["shirt-knit-sweater"]},
 {id:"shirt-quilted-jacket",name:"Prošívaná bunda",category:"top",part:"shirt",cut:"painted-long-top",slot:"shirt",anchor:"spine+arms",layers:["far-sleeve","torso","near-sleeve"],palette:paintedTopPalettes.jacket,fit:paintedTopSpecs["shirt-quilted-jacket"]},
 {id:"shirt-hoodie",name:"Mikina s kapucí",category:"top",part:"shirt",cut:"painted-hooded-top",slot:"shirt",anchor:"spine+arms",layers:["far-sleeve","torso","hood","near-sleeve"],palette:paintedTopPalettes.hoodie,fit:paintedTopSpecs["shirt-hoodie"]},
 {id:"shirt-blazer",name:"Společenské sako",category:"top",part:"shirt",cut:"painted-long-top",slot:"shirt",anchor:"spine+arms",layers:["far-sleeve","torso","near-sleeve"],palette:paintedTopPalettes.blazer,fit:paintedTopSpecs["shirt-blazer"]},
 {id:"shirt-wool-coat",name:"Dlouhý vlněný kabát",category:"top",part:"shirt",cut:"painted-coat",slot:"shirt",anchor:"spine+arms+pelvis+thighs",layers:["far-sleeve","coat-tail","torso","near-sleeve"],palette:paintedTopPalettes.coat,fit:paintedTopSpecs["shirt-wool-coat"]},
 {id:"pants-denim",name:"Džíny",category:"bottom",part:"pants",cut:"pants",slot:"pants",anchor:"pelvis+legs",layers:["far-leg","seat","near-leg"],palette:denimPalette,fit:{}},
 {id:"pants-green",name:"Kraťasy",category:"bottom",part:"pants",cut:"shorts",slot:"pants",anchor:"pelvis+thighs",layers:["far-leg","seat","near-leg"],palette:shortsPalette,fit:meadow.pants},
 {id:"pants-shorts-long",name:"Dlouhé kraťasy",category:"bottom",part:"pants",cut:"shorts",slot:"pants",anchor:"pelvis+thighs",layers:["far-leg","seat","near-leg"],palette:shortStylePalettes.long,fit:shortStyleFits.long},
 {id:"pants-shorts-sport",name:"Teplákové kraťasy",category:"bottom",part:"pants",cut:"shorts",slot:"pants",anchor:"pelvis+thighs",layers:["far-leg","seat","near-leg"],palette:shortStylePalettes.sport,fit:shortStyleFits.sport},
 {id:"pants-shorts-denim",name:"Džínové kraťasy",category:"bottom",part:"pants",cut:"shorts",slot:"pants",anchor:"pelvis+thighs",layers:["far-leg","seat","near-leg"],palette:shortStylePalettes.denim,fit:shortStyleFits.denim},
 {id:"pants-joggers",name:"Klasické tepláky",category:"bottom",part:"pants",cut:"painted-long-bottom",slot:"pants",anchor:"pelvis+legs",layers:["far-leg","near-leg","seat"],palette:paintedBottomPalettes.classic,fit:paintedBottomSpecs.classic},
 {id:"pants-loose",name:"Volné tepláky",category:"bottom",part:"pants",cut:"painted-long-bottom",slot:"pants",anchor:"pelvis+legs",layers:["far-leg","near-leg","seat"],palette:paintedBottomPalettes.loose,fit:paintedBottomSpecs.loose},
 {id:"pants-leggings",name:"Legíny",category:"bottom",part:"pants",cut:"painted-long-bottom",slot:"pants",anchor:"pelvis+legs",layers:["far-leg","near-leg","seat"],palette:paintedBottomPalettes.leggings,fit:paintedBottomSpecs.leggings},
 {id:"shoes-high",name:"Tenisky",category:"shoes",part:"boots",cut:"boots",slot:"shoes",anchor:"ankle+toe",layers:["far-foot","near-foot"],palette:highShoePalette,fit:{}},
 {id:"shoes-low",name:"Polobotky",category:"shoes",part:"boots",cut:"boots-low",slot:"shoes",anchor:"ankle+toe",layers:["far-foot","near-foot"],palette:lowShoePalette,fit:meadow.boots},
 {id:"shoes-slides",name:"Pantofle",category:"shoes",part:"boots",cut:"open-slide",slot:"shoes",anchor:"ankle+toe",layers:["far-foot","near-foot"],palette:shoeStylePalettes.slide,fit:shoeStyleFits.slide},
 {id:"shoes-flipflops",name:"Žabky",category:"shoes",part:"boots",cut:"open-flip",slot:"shoes",anchor:"ankle+toe",layers:["far-foot","near-foot"],palette:shoeStylePalettes.flip,fit:shoeStyleFits.flip},
 {id:"shoes-ice-skates",name:"Zimní brusle",category:"shoes",part:"boots",cut:"ice-skate",slot:"shoes",anchor:"ankle+toe",layers:["far-foot","near-foot"],palette:shoeStylePalettes.ice,fit:shoeStyleFits.ice},
 {id:"shoes-roller-skates",name:"Kolečkové brusle",category:"shoes",part:"boots",cut:"roller-skate",slot:"shoes",anchor:"ankle+toe",layers:["far-foot","near-foot"],palette:shoeStylePalettes.roller,fit:shoeStyleFits.roller},
 {id:"shoes-wellies",name:"Holínky",category:"shoes",part:"boots",cut:"rubber-boot",slot:"shoes",anchor:"ankle+toe",layers:["far-foot","near-foot"],palette:shoeStylePalettes.rubber,fit:shoeStyleFits.rubber},
 {id:"scarf-knit",name:"Šála",category:"accessories",part:"scarf",cut:"scarf",slot:"neck",anchor:"neck",layers:["neck-back","neck-front"],palette:scarfPalette,fit:{}},
 {id:"bow-meadow",name:"Motýlek",category:"accessories",part:"scarf",cut:"bow",slot:"neck",anchor:"neck",layers:["neck-front"],palette:bowPalette,fit:meadow.scarf},
 {id:"neck-chain",name:"Řetízek",category:"accessories",part:"scarf",cut:"necklace",slot:"neck",anchor:"neck+spine",layers:["neck-front"],palette:necklacePalette,fit:{atlas:null,chain:true}},
 {id:"wrist-watch",name:"Hodinky",category:"accessories",part:"watch",cut:"wristwatch",slot:"wrist",anchor:"elbow+hand",layers:["wrist"],palette:watchPalette,fit:{}}
];
const wardrobeById=Object.fromEntries(wardrobeCatalog.map(item=>[item.id,item]));
const wardrobePresets=[
 ["cap-classic","shirt-striped","pants-denim","shoes-high","scarf-knit"],
 ["hat-frog","shirt-sun","pants-green","shoes-low","bow-meadow"]
];
const fitted=Object.fromEntries(wardrobePresets[0].map(id=>{
 const item=wardrobeById[id];
 return [item.part,{...garmentCuts[item.part],id,cut:item.cut}];
}));
// The lab is a temporary fitting room: keep colors while switching pieces,
// but do not write skin choices to either browser storage or a player profile.
// Stable IDs will be the keys for the later game/profile integration.
const wardrobeColors={};
function validColor(value){return typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value)}
function colorsFor(id){return wardrobeColors[id]||wardrobeById[id]?.palette?.defaults}
function setWardrobeColor(id,index,value){
 const item=wardrobeById[id];if(!item?.palette||![0,1].includes(index)||!validColor(value))return false;
 const color=[...colorsFor(id)];color[index]=value.toLowerCase();wardrobeColors[id]=color;
 return true;
}
function resetWardrobeColor(id){
 if(!wardrobeById[id]?.palette)return;
 delete wardrobeColors[id];
}
function fitVariant(part,overrides={}){
 const cut=garmentCuts[part];
 if(!cut)throw Error("Neznámý střih "+part);
 const next={...cut,id:wardrobePresets[0].find(id=>wardrobeById[id].part===part),...overrides,slot:cut.slot};
 if(cut.views)next.views={...cut.views,...overrides.views};
 if(part==="pants"&&next.atlas!==fitted.pants.atlas){
  denimBase=null;trouserCuts.clear();
 }
 fitted[part]=next;
}
function garmentAssets(){
 // Keep the original shared atlases resident; new individual atlases load on demand.
 return [...new Set([...Object.values(garmentCuts),...Object.values(meadow)].map(cut=>cut.atlas).filter(Boolean))];
}
function closedShoeWorn(){return worn.has("boots")&&!fitted.boots.open}
function wearId(id){
 const item=wardrobeById[id];if(!item)return false;
 fitVariant(item.part,{...item.fit,id,cut:item.cut});worn.add(item.part);return true;
}
// Legacy test shim only. The live wardrobe uses stable IDs.
function wear(part,second){
 const id=wardrobePresets[Number(!!second)].find(key=>wardrobeById[key].part===part);
 return wearId(id);
}
const extraWardrobeArt={},extraWardrobePending=new Map();
function sourceFor(id){return art[id]||extraWardrobeArt[id]}
// A different textile may not have the same transparent crotch and leg
// outline as the approved shorts. Reuse that exact original alpha silhouette
// for the denim front, keeping the denim paint, pockets and rolled hems.
const shortFrontCache=new WeakMap();
function shortFrontPanel(img,style){
 const master=sourceFor("meadow");if(!master)return null;
 const hit=shortFrontCache.get(img);if(hit?.master===master)return hit.panel;
 const panel=document.createElement("canvas");panel.width=412;panel.height=331;
 const g=panel.getContext("2d");g.drawImage(img,...style.material,0,0,412,331);
 g.drawImage(img,...style.front,0,0,412,331);
 g.globalCompositeOperation="destination-in";
 g.drawImage(master,838,880,412,331,0,0,412,331);
 g.globalCompositeOperation="source-over";
 shortFrontCache.set(img,{master,panel});return panel;
}
function loadWardrobeArt(id){
 if(sourceFor(id))return Promise.resolve();
 if(extraWardrobePending.has(id))return extraWardrobePending.get(id);
 const img=new Image();img.src="/panacek-testeditor/zkusebna/assets/puppet-lab/"+id+".webp"+(id==="bunny-ears"?"?v=43":"");
 const pending=img.decode().then(()=>{extraWardrobeArt[id]=img}).finally(()=>extraWardrobePending.delete(id));
 extraWardrobePending.set(id,pending);return pending;
}
// Two disjoint paint groups plus an optional untouched region. Coordinates
// are normalized to the original 1254px atlas (except crown), never the sprite
// drawn on the character. The masks cannot spill into a neighbour on the atlas.
const wardrobeMasks=new WeakMap(),wardrobeTextureCache=new Map(),wardrobeInkCache=new Map();
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
function luma([r,g,b]){return .2126*r+.7152*g+.0722*b}
function shadeRgb(pixel,base,target){
 const v=luma(pixel),ref=luma(base);
 if(v<=ref)return target.map(c=>Math.round(c*v/Math.max(1,ref)));
 const light=(v-ref)/Math.max(1,255-ref);
 return target.map(c=>Math.round(c+(255-c)*light));
}
function hatExtraTop(){return worn.has("cap")?(fitted.cap.extraTop||0):0}
const duckRects=[[8,7,541,523],[563,6,545,525],[1123,8,538,521]];
function smoothMask(a,b,value){return Math.max(0,Math.min(1,(value-a)/(b-a)))}
function maskWeights(id,x,y,r,g,b){
 const peak=Math.max(1,r,g,b);
 const warm=smoothMask(-.06,.32,(r-b)/peak);
 const redToGold=smoothMask(.37,.65,g/Math.max(1,r));
 switch(id){
  case "bottom-classic":
  case "bottom-leggings":{const q=smoothMask(.03,.24,(r-b)/peak)*smoothMask(.015,.13,(r-g)/peak);return [1-q,q]}
  case "bottom-loose":{const q=1-smoothMask(.16,.29,(r-g)/peak);return [1-q,q]}
  case "top-hoodie":{const q=smoothMask(-.015,.08,(r-g)/peak);return [1-q,q]}
  case "top-blazer":{
   // Brass buttons and pale shirt insert keep the original paint.
   if((r-b)/peak>.16||Math.min(r,g,b)>154)return [0,0];
   const q=smoothMask(.37,.68,r/peak)*smoothMask(65,118,peak);return [1-q,q];
  }
  case "top-coat":{const q=1-smoothMask(.04,.19,(g-b)/peak);return [1-q,q]}
  case "top-cotton":{const q=1-smoothMask(.23,.36,(r-g)/peak);return [1-q,q]}
  case "top-sweater":{const q=smoothMask(.04,.25,(r-b)/peak);return [1-q,q]}
  case "top-jacket":{const q=1-smoothMask(.08,.30,(r-b)/peak);return [1-q,q]}
  case "stripes":{const p=smoothMask(.20,.49,(r-g)/Math.max(1,r));return [p,1-p]}
  case "wizard-hat":{
   if(y>=540*1254/772)return [0,0];
   const q=smoothMask(-.04,.30,(r-b)/peak);
   return [1-q,q];
  }
  case "duck-hat":{
   const px=x*1671/1254,py=y*537/1254,view=Math.min(2,Math.floor(px/557));
   const [sx,sy,sw,sh]=duckRects[view],u=(px-sx)/sw,v=(py-sy)/sh;
   // The eye ellipses include the original glints and dark edging.
   let eye=0;
   for(const [ex,ey] of view===0?[[.346,.345],[.678,.345]]:view===1?[[.742,.329]]:[]){
    const d=Math.hypot((u-ex)/.047,(v-ey)/.052);
    const dark=1-smoothMask(105,165,peak);
    const glint=smoothMask(.58,.88,b/peak)*smoothMask(110,185,peak);
    eye=Math.max(eye,(1-smoothMask(1.0,1.2,d))*Math.max(dark,glint));
   }
   const billRegion=view===0&&u>.32&&u<.70&&v>.32&&v<.55||view===1&&u>.76&&v>.28&&v<.53;
   const q=billRegion?smoothMask(.36,.44,(r-g)/peak)*(1-eye):0;
   return [Math.max(0,1-eye-q),q];
  }
  case "headphones":{
   // Teal fabric on the bridge and cups has independent color channels.
   // The original gold padding and stitches remain untouched.
   const teal=1-smoothMask(-.02,.22,(r-b)/peak);
   return y<450*1254/764?[teal,0]:[0,teal];
  }
  case "traffic-cone":{
   const stripe=1-smoothMask(.23,.43,(r-g)/peak);return [1-stripe,stripe];
  }
  case "bunny-ears":{
   // The rear view has no pink interior. Keep its pale seam in the outer group.
   const inner=x>=387*1254/555?0:smoothMask(.21,.36,(r-g)/peak);
   return [1-inner,inner];
  }
  case "antennae":{
   const q=smoothMask(.03,.25,(r-g)/peak);
   return [1-q,q];
  }
  case "felt-hat":{
   // Teal felt and coral ribbon are different painted materials.
   // Preserve the gold stitching and the embedded neutral head-alpha mask.
   if(y>=440*1254/680)return [0,0];
   const main=smoothMask(-.02,.16,(g-r)/peak)*smoothMask(-.04,.10,(b-r)/peak);
   const ribbon=smoothMask(.23,.48,(r-g)/peak)*smoothMask(.18,.42,(r-b)/peak);
   return [main,ribbon];
  }
  case "crown":{const q=smoothMask(-.10,.20,(b-r)/peak);return [1-q,q]}
  case "cap-classic":
   // The fourth sprite, at bottom right, is a boot and must not be changed.
   return x<638||y<639?[1-redToGold,redToGold]:[0,0];
  case "frog":{
   // Green knitted fabric only. Cream eyes, black pupils, reflections and
   // the brown stitched mouth remain untouched in every view.
   if(y>385)return [0,0];
   const green=smoothMask(-.015,.10,(g-r)/peak)*smoothMask(.10,.30,(g-b)/peak);
   let fold;
   if(x<420){const u=(x-210)/210;fold=235+15*u*u}
   else if(x<824){const u=(x-430)/394;fold=267-50*u+4*Math.sin(u*Math.PI)}
   else{const u=(x-1036)/210;fold=258-14*u*u}
   const edge=smoothMask(fold-4,fold+4,y);
   return [green*(1-edge),green*edge];
  }
  case "sun":{
   // Golden plain fabric tile bottom-left; separate painted sweater above
   // the shorts at right. Only the embroidered sun and ribbed hem are trim.
   if(x<414&&y>826)return [1,0];
   if(x<824||y<409||y>815)return [0,0];
   const hem=smoothMask(735,746,y);
   const motif=x>1035&&x<1167&&y>505&&y<635?
    smoothMask(.26,.46,b/Math.max(1,r))*smoothMask(.65,.78,g/Math.max(1,r)):0;
   const q=Math.max(hem,motif);return [1-q,q];
  }
  case "denim":
   return y>625?[1-warm,warm]:[0,0];
  case "shorts":
   return y>830&&x>417?[1-warm,warm]:[0,0];
  case "scarf":{
   // The top half of this shared sheet contains boots. The scarf's two
   // wrapped bands and hanging fringe have separate masks with curved joins.
   if(y<655)return [0,0];
   if(x<640){
    const u=Math.max(0,Math.min(1,(x-50)/545));
    const fold=818+44*Math.sin(Math.PI*u)-17*u;
    const top=1-smoothMask(fold-5,fold+5,y);
    const fringe=smoothMask(1106,1119,y);
    return [1-Math.max(top,fringe),Math.max(top,fringe)];
   }
   const u=Math.max(0,Math.min(1,(x-660)/545));
   const fold=812+48*Math.sin(Math.PI*u)+8*u;
   const top=1-smoothMask(fold-5,fold+5,y);return [1-top,top];
  }
  case "bow":
   return x<740&&y>435&&y<810?[1-redToGold,redToGold]:[0,0];
  default:return [0,0]
 }
}
// Decorations are independent fitting-room state, not new catalog items or
// new motion tracks. Unsupported cuts keep their original texture exactly.
let textileDecor=null;
const patternedShirts=new Set(["shirt-striped","shirt-long-cotton"]);
const shirtPatterns=["original","solid","stripes","dots","checks","stars","flowers"];
const shirtPrints=["none","heart","star","rainbow","flower","paw","fox"];
const shirtPrintSides=["front","back","both"];
const shirtDecorations={};
function shirtDecoration(id){return shirtDecorations[id]||{pattern:"original",print:"none",placement:"front"}}
function setShirtDecoration(id,key,value){
 const allowed={pattern:shirtPatterns,print:shirtPrints,placement:shirtPrintSides}[key];
 if(!(patternedShirts.has(id)||textileDecor?.supports(id,key))||!allowed?.includes(value))return false;
 shirtDecorations[id]={...shirtDecoration(id),[key]:value};return true;
}
function resetShirtDecoration(id){delete shirtDecorations[id]}
const patternedTextureCache=new Map(),patternLightingCache=new WeakMap();
function pointStar(x,y,arms,outer,inner,phase=-Math.PI/2){
 const pts=[];for(let i=0;i<arms*2;i++){const a=phase+i*Math.PI/arms,r=i%2?inner:outer;pts.push([x+r*Math.cos(a),y+r*Math.sin(a)])}return pts;
}
function artPath(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()}
function patternTile(kind,main,accent){
 const tile=document.createElement("canvas");tile.width=tile.height=112;
 const c=tile.getContext("2d");c.fillStyle=main;c.fillRect(0,0,112,112);c.fillStyle=accent;
 if(kind==="stripes"){c.fillRect(0,58,112,54)}
 else if(kind==="dots"){
  for(const [x,y] of [[28,28],[84,84]]){c.beginPath();c.arc(x,y,15,0,Math.PI*2);c.fill()}
 }else if(kind==="checks"){
  c.globalAlpha=.48;c.fillRect(0,0,56,112);c.fillRect(0,0,112,56);c.globalAlpha=.7;c.fillRect(0,0,56,56);
 }else if(kind==="stars"){
  for(const [x,y,r] of [[28,28,21],[84,84,21]]){artPath(c,pointStar(x,y,5,r,r*.44));c.fill()}
 }else if(kind==="flowers"){
  for(const [x,y] of [[28,28],[84,84]]){
   for(let j=0;j<5;j++){const a=j*Math.PI*2/5;c.beginPath();c.ellipse(x+Math.cos(a)*10,y+Math.sin(a)*10,10,7,a,0,Math.PI*2);c.fill()}
   c.fillStyle=main;c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();c.fillStyle=accent;
  }
 }
 return c.getImageData(0,0,112,112).data;
}
// Algebraic unmixing of the two source stripe colors, rather than a flat
// color overlay. The original lighting and cloth texture remain but dark
// and light stripes map to a common fabric reflectance. Alpha never changes.
// The cotton atlas has a different native hue pair; its cuff/collar/pocket
// remain the trim channel, with original stitching and folds.
function shirtLight(r,g,cotton){return Math.max(.22,Math.min(1.42,cotton?(r-g)/120:(186*r-76*g)/28376))}
function patternedShirtTexture(item,src,pattern){
 const colors=colorsFor(item.id),key=item.id+"|"+pattern+"|"+colors.join("|");
 const hit=patternedTextureCache.get(item.id);if(hit?.key===key&&hit.src===src)return hit.canvas;
 const cotton=item.id==="shirt-long-cotton",w=src.width,h=src.height,maxY=cotton?h:Math.ceil(.49*h);
 let lighting=patternLightingCache.get(src);
 if(!lighting){
  const read=document.createElement("canvas");read.width=w;read.height=h;const c=read.getContext("2d",{willReadFrequently:true});c.drawImage(src,0,0);
  const data=c.getImageData(0,0,w,maxY),light=new Float32Array(w*maxY),trim=new Uint8Array(w*maxY);
  for(let i=0,k=0;i<data.data.length;i+=4,k++){
   const d=data.data,r=d[i],g=d[i+1],b=d[i+2];if(!d[i+3])continue;
   const q=cotton?maskWeights("top-cotton",0,0,r,g,b)[1]:0;
   trim[k]=Math.round(q*255);
   light[k]=q>.55?Math.max(.24,Math.min(1.4,luma([r,g,b])/luma([232,200,158]))):shirtLight(r,g,cotton);
  }
  if(!cotton){
   // Remove the narrow painted/antialiased boundary left by the former
   // stripes after unmixing. Blend only where native stripe dominance
   // changes, and use only opaque neighbours; edges and seam relief
   // elsewhere keep the original shading.
   const mix=new Float32Array(light.length),d=data.data;
   for(let k=0;k<light.length;k++){const i=4*k;if(d[i+3]<160)continue;
    const r=d[i],g=d[i+1],sum=Math.max(1,186*r-76*g);
    mix[k]=Math.max(0,Math.min(1,(214*r-240*g)/sum));
   }
   const original=light.slice();
   for(let y=9;y<maxY-9;y++)for(let x=9;x<w-9;x++){
    const k=y*w+x;if(d[4*k+3]<230)continue;
    const near=[k-5,k+5,k-5*w,k+5*w],m=mix[k];
    if(!near.some(n=>d[4*n+3]>230&&Math.abs(mix[n]-m)>.27))continue;
    let sum=0,count=0;
    for(const n of [k-8,k+8,k-8*w,k+8*w,k-6-6*w,k+6-6*w,k-6+6*w,k+6+6*w]){
     if(d[4*n+3]>230){sum+=original[n];count++}
    }
    if(count)light[k]=original[k]*.18+sum/count*.82;
   }
  }
  lighting={light,trim};patternLightingCache.set(src,lighting);
 }
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext("2d");ctx.drawImage(src,0,0);
 const pixels=ctx.getImageData(0,0,w,maxY),d=pixels.data,tile=patternTile(pattern,...colors),accent=rgb(colors[1]);
 for(let i=0,k=0;i<d.length;i+=4,k++){
  if(!d[i+3])continue;
  const x=k%w,y=Math.floor(k/w),q=lighting.trim[k]/255,tileIndex=4*((y%112)*112+(x%112)),v=lighting.light[k];
  for(let j=0;j<3;j++){
   const base=tile[tileIndex+j]*(1-q)+accent[j]*q;
   d[i+j]=Math.round(v<=1?base*v:base+(255-base)*(v-1)*.52);
  }
 }
 ctx.putImageData(pixels,0,0);
 patternedTextureCache.set(item.id,{key,src,canvas});return canvas;
}
// Original, small painted print illustrations. Cached per motif and accent;
// body passes only draw the cached stamp inside the established torso clip.
const shirtPrintCache=new Map();
function shirtPrintArt(kind,accent){
 const key=kind+"|"+accent;if(shirtPrintCache.has(key))return shirtPrintCache.get(key);
 const canvas=document.createElement("canvas");canvas.width=canvas.height=144;
 const c=canvas.getContext("2d");c.translate(72,72);c.lineJoin=c.lineCap="round";
 const fill=(color,stroke="#754d3b",width=2.3)=>{c.fillStyle=color;c.fill();if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}};
 const ellipse=(x,y,rx,ry,col,stroke=null,rot=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);fill(col,stroke)};
 const grad=(top,bottom)=>{const g=c.createLinearGradient(-24,-40,24,46);g.addColorStop(0,top);g.addColorStop(1,bottom);return g};
 const accentGrad=grad("#fff7dc",accent);
 if(kind==="heart"){
  c.beginPath();c.moveTo(0,45);c.bezierCurveTo(-15,33,-56,6,-51,-20);c.bezierCurveTo(-46,-46,-15,-48,0,-23);c.bezierCurveTo(15,-48,46,-46,51,-20);c.bezierCurveTo(56,6,15,33,0,45);c.closePath();fill(accentGrad,"#6f3a43",3);ellipse(-28,-20,8,14,"#ffffff55",null,-.65);
 }else if(kind==="star"){
  artPath(c,pointStar(0,0,5,53,24));fill(accentGrad,"#8d6338",3);ellipse(-14,-16,5,5,"#fff9e8");
 }else if(kind==="rainbow"){
  for(const [r,color] of [[48,"#c96961"],[37,"#deb56a"],[26,"#7da58a"],[15,"#698dba"]]){
   c.beginPath();c.arc(0,20,r,Math.PI,0);c.lineWidth=10;c.strokeStyle=color;c.stroke();
  }
  for(const x of [-43,43]){ellipse(x,24,17,11,"#fff3d4","#a78e78");ellipse(x-5,17,12,11,"#fff3d4");ellipse(x+7,17,11,10,"#fff3d4")}
 }else if(kind==="flower"){
  c.beginPath();c.moveTo(0,53);c.quadraticCurveTo(5,25,0,-6);c.strokeStyle="#577754";c.lineWidth=7;c.stroke();
  ellipse(-13,31,20,9,"#72a37b","#506c50",.6);ellipse(13,20,19,9,"#72a37b","#506c50",-.7);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;ellipse(Math.cos(a)*27,Math.sin(a)*27-15,22,13,accentGrad,"#7e5145",a)}
  ellipse(0,-15,15,15,"#eeb75a","#966d3e");ellipse(-4,-19,4,4,"#fff2b6")
 }else if(kind==="paw"){
  for(const [x,y,rx,ry,r] of [[-36,-19,12,18,-.5],[-13,-34,12,19,-.15],[13,-34,12,19,.15],[36,-19,12,18,.5]])ellipse(x,y,rx,ry,accentGrad,"#79513c",r);
  c.beginPath();c.moveTo(-32,26);c.bezierCurveTo(-45,0,-12,-12,0,-3);c.bezierCurveTo(12,-12,45,0,32,26);c.quadraticCurveTo(16,45,0,36);c.quadraticCurveTo(-16,45,-32,26);c.closePath();fill(accentGrad,"#79513c",3);
 }else if(kind==="fox"){
  c.beginPath();c.moveTo(-48,13);c.lineTo(-49,-45);c.quadraticCurveTo(-42,-53,-18,-24);c.quadraticCurveTo(0,-30,18,-24);c.quadraticCurveTo(42,-53,49,-45);c.lineTo(48,13);c.quadraticCurveTo(44,34,0,49);c.quadraticCurveTo(-44,34,-48,13);c.closePath();fill(grad("#f0ba6c","#c36438"),"#865232",3);
  artPath(c,[[-42,-35],[-25,-19],[-42,-16]]);fill("#f4d0b1",null);artPath(c,[[42,-35],[25,-19],[42,-16]]);fill("#f4d0b1",null);
  c.beginPath();c.moveTo(-45,12);c.quadraticCurveTo(-19,4,0,29);c.quadraticCurveTo(19,4,45,12);c.quadraticCurveTo(41,32,0,49);c.quadraticCurveTo(-41,32,-45,12);c.closePath();fill("#fff0d3",null);
  ellipse(-21,8,4,5,"#49362e");ellipse(21,8,4,5,"#49362e");ellipse(0,28,7,5,"#49362e");ellipse(-22,5,1.4,1.4,"#fff7dd");ellipse(20,5,1.4,1.4,"#fff7dd");
 }
 // Tiny fabric-like highlights in the ink; not a separate opaque rectangle.
 c.globalCompositeOperation="source-atop";c.globalAlpha=.07;c.fillStyle="#fff6d8";
 for(let y=-66;y<66;y+=3)for(let x=-66+(y%5);x<66;x+=7)c.fillRect(x,y,2,1);
 c.globalAlpha=1;c.globalCompositeOperation="source-over";
 if(shirtPrintCache.size>=24)shirtPrintCache.delete(shirtPrintCache.keys().next().value);
 shirtPrintCache.set(key,canvas);return canvas;
}
function paintShirtPrint(ctx,item,view,width,height){
 if(!patternedShirts.has(item.id))return;
 const {print,placement}=shirtDecoration(item.id);if(print==="none")return;
 const back=view==="back"||view==="ladder",side=view!=="front"&&!back;
 const frontMark=placement!=="back",backMark=placement!=="front";
 if(!side&&(back?!backMark:!frontMark))return;
 const img=shirtPrintArt(print,colorsFor(item.id)[1]);
 const size=Math.max(24,Math.min(66,width*1.07,height*.66)),y=Math.max(13,Math.min(37,height*.30));
 // Side is an actual profile: compress the printed chest/back as it turns
 // around the torso, with the original near arm occluding it afterwards.
 function stamp(x,squash){ctx.drawImage(img,x-size*squash/2,y,size*squash,size)}
 if(side){if(frontMark)stamp(width*.51,.47);if(backMark)stamp(-width*.55,.47)}
 else stamp(item.id==="shirt-long-cotton"&&!back?-11:0,1);
}
function textureFor(item,plain=false){
 const src=sourceFor(item.atlas),entry=wardrobeById[item.id],palette=entry?.palette;
 if(!src||!palette?.mask)return src;
 const decor=shirtDecoration(item.id);
 if(patternedShirts.has(item.id)&&decor.pattern!=="original")return patternedShirtTexture(item,src,decor.pattern);
 const textile=!plain&&textileDecor?.texture(item,src,decor);if(textile)return textile;
 const colors=colorsFor(item.id),nativeColors=palette.sourceDefaults||palette.defaults;
 if(colors.every((c,i)=>c===nativeColors[i]))return src;
 const key=item.id+":"+item.atlas+":"+colors.join(":");
 if(wardrobeTextureCache.has(key)){
  const cached=wardrobeTextureCache.get(key);
  if(cached.src===src){wardrobeTextureCache.delete(key);wardrobeTextureCache.set(key,cached);return cached.canvas}
  wardrobeTextureCache.delete(key);
 }
 const w=src.width,h=src.height,canvas=document.createElement("canvas");
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(src,0,0);
 const maxY=Math.ceil(h*(palette.maxY||1)),pixels=ctx.getImageData(0,0,w,maxY);
 let masks=wardrobeMasks.get(src);
 if(!masks){masks=new Map();wardrobeMasks.set(src,masks)}
 if(!masks.has(palette.mask)){
  const primary=new Uint8Array(w*maxY),secondary=new Uint8Array(w*maxY);
  for(let i=0,k=0;i<pixels.data.length;i+=4,k++){
   const d=pixels.data;if(!d[i+3])continue;
   const [p,q]=maskWeights(palette.mask,(k%w)*1254/w,Math.floor(k/w)*1254/h,d[i],d[i+1],d[i+2]);
   primary[k]=Math.round(255*p);secondary[k]=Math.min(255-primary[k],Math.round(255*q));
  }
  masks.set(palette.mask,[primary,secondary]);
 }
 const [main,accent]=masks.get(palette.mask),bases=nativeColors.map(rgb),targets=colors.map(rgb);
 const active=colors.map((c,i)=>c!==nativeColors[i]);
 // Lighting lookup preserves the original painted texture and transparency.
 const tables=bases.map((base,i)=>Array.from({length:256},(_,value)=>shadeRgb([value,value,value],base,targets[i])));
 const d=pixels.data;
 for(let i=0,k=0;i<d.length;i+=4,k++){
  const p=active[0]?main[k]:0,q=active[1]?accent[k]:0;
  if(!d[i+3]||!(p+q))continue;
  const shade=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
  const first=tables[0][shade],second=tables[1][shade],rest=255-p-q;
  for(let c=0;c<3;c++)d[i+c]=Math.round((first[c]*p+second[c]*q+d[i+c]*rest)/255);
 }
 ctx.putImageData(pixels,0,0);
 // At least five simultaneously worn pieces must remain cached. Keep at most
 // one colored texture per stable ID and six recent pieces, not six colors
 // of the same piece (which would redraw the other garments every frame).
 for(const old of wardrobeTextureCache.keys())if(old.startsWith(item.id+":"))wardrobeTextureCache.delete(old);
 wardrobeTextureCache.set(key,{src,canvas});
 while(wardrobeTextureCache.size>6)wardrobeTextureCache.delete(wardrobeTextureCache.keys().next().value);
 return canvas;
}
function wardrobeTint(item,index,hex){
 const palette=wardrobeById[item.id]?.palette;
 if(!palette)return hex;
 const color=colorsFor(item.id)[index];if(color===palette.defaults[index])return hex;
 const key=item.id+":"+index+":"+color+":"+hex;
 if(wardrobeInkCache.has(key))return wardrobeInkCache.get(key);
 const tinted="#"+shadeRgb(rgb(hex),rgb(palette.defaults[index]),rgb(color)).map(c=>c.toString(16).padStart(2,"0")).join("")+hex.slice(7);
 wardrobeInkCache.set(key,tinted);
 while(wardrobeInkCache.size>512)wardrobeInkCache.delete(wardrobeInkCache.keys().next().value);
 return tinted;
}
// Existing short-sleeve paints use the first stripe's palette.
function stripeTint(tee,hex){return wardrobeTint(tee,0,hex)}
function fitPanel(){
 const el=id=>document.querySelector("#"+id),pieces=el("garments"),category=el("wardrobe-category"),
 current=el("wardrobe-current"),colors=el("wardrobe-colors"),clear=el("wardrobe-clear"),remove=el("wardrobe-remove"),
 message=el("wardrobe-message"),label0=el("color-label-0"),label1=el("color-label-1"),inputs=[el("color-0"),el("color-1")];
 const decorPanel=el("shirt-decoration"),patternSelect=el("shirt-pattern"),printSelect=el("shirt-print"),placementSelect=el("shirt-placement");
 let chosen="cap-classic",loadVersion=0;
 function visibleItems(){return wardrobeCatalog.filter(item=>item.category===category.value)}
 const itemLabel=item=>item.id==="shirt-striped"?"Tričko s krátkým rukávem":item.name;
 function selection(){
  const items=visibleItems();
  const wornItem=items.find(item=>worn.has(item.part)&&fitted[item.part]?.id===item.id);
  if(!items.some(item=>item.id===chosen))chosen=wornItem?.id||items[0]?.id;
  return wardrobeById[chosen];
 }
 function update(){
  const item=selection();pieces.replaceChildren();
  for(const entry of visibleItems()){
   const b=document.createElement("button");b.type="button";b.textContent=itemLabel(entry);b.dataset.item=entry.id;
   const equipped=worn.has(entry.part)&&fitted[entry.part]?.id===entry.id;
   b.setAttribute("aria-pressed",String(equipped));
   b.onclick=()=>{chosen=entry.id;wearId(chosen);update();refresh(entry)};
   pieces.append(b);
  }
  for(const [i,id] of ["setA","setB"].entries())el(id).setAttribute("aria-pressed",String(worn.size===wardrobePresets[i].length&&wardrobePresets[i].every(id=>{
   const part=wardrobeById[id].part;return worn.has(part)&&fitted[part]?.id===id;
  })));
  clear.textContent=worn.size?"Svléct vše":"Obléct vše";
  const equipped=item&&worn.has(item.part)&&fitted[item.part]?.id===item.id;
  current.textContent=item?(equipped?itemLabel(item)+" · na panáčkovi":itemLabel(item)+" · odloženo"):"";
  remove.hidden=!equipped;
  colors.hidden=!item?.palette;
  message.textContent=item&&!item.palette?"Tento kus zatím používá původní barvy.":"";
  if(item?.palette){
   const palette=colorsFor(item.id);label0.textContent=item.palette.labels[0];label1.textContent=item.palette.labels[1];
   inputs.forEach((input,i)=>{input.value=palette[i]});
  }
  const enabled=patternedShirts.has(item?.id)||textileDecor?.supports(item?.id,"pattern"),decor=shirtDecoration(item?.id);
  const prints=patternedShirts.has(item?.id)||textileDecor?.supports(item?.id,"print");
  printSelect.closest("label").hidden=!prints;placementSelect.closest("label").hidden=!prints;
  el("shirt-decoration-reset").textContent=prints?"Obnovit vzor a obrázek":"Obnovit vzor";
  decorPanel.hidden=!enabled;
  if(enabled){
   patternSelect.value=decor.pattern;printSelect.value=decor.print;placementSelect.value=decor.placement;
   placementSelect.disabled=decor.print==="none";
   if(decor.pattern!=="original"){label0.textContent="Barva látky";label1.textContent="Barva vzoru a detailů"}
   else if(decor.print!=="none")label1.textContent=item.id==="shirt-striped"?"Světlé pruhy a detaily":"Kontrastní lem a detaily";
   el("original-pattern-label").textContent=item.id==="shirt-striped"?"Původní proužky":"Původní kresba";
  }
 }
 function refresh(item){
  const token=++loadVersion;
  if(ready)render();
  const fit=item&&worn.has(item.part)&&fitted[item.part];
  const pending=fit?[fit.atlas,fit.sideAtlas].filter(atlas=>atlas&&!sourceFor(atlas)&&!garmentAssets().includes(atlas)):[];
  if(pending.length){
   message.textContent="Načítám "+item.name.toLowerCase()+"…";
   Promise.all(pending.map(loadWardrobeArt)).then(()=>{
    if(token===loadVersion&&selection()?.id===item.id)message.textContent="";
    if(ready&&worn.has(item.part)&&fitted[item.part]?.id===item.id)render()
   }).catch(()=>{if(token===loadVersion&&selection()?.id===item.id)message.textContent="Kus se nepodařilo načíst. Klepni na něj znovu."});
  }
 }
 category.value="head";category.onchange=()=>{chosen=null;loadVersion++;update();const item=selection();if(item&&worn.has(item.part)&&fitted[item.part]?.id===item.id)refresh(item)};
 for(const [i,id] of ["setA","setB"].entries())el(id).onclick=()=>{
  worn.clear();wardrobePresets[i].forEach(wearId);chosen=null;update();refresh();
 };
 clear.onclick=()=>{if(worn.size)worn.clear();else Object.keys(fitted).forEach(part=>worn.add(part));update();refresh(wardrobeById[fitted.cap.id])};
 remove.onclick=()=>{const item=selection();if(item)worn.delete(item.part);update();refresh()};
 // A color picker can emit many input events while dragging. Commit at most once
 // per repaint; never change clock, mode or the playback state.
 let colorFrame=false;
 inputs.forEach((input,i)=>{input.oninput=()=>{
  if(!setWardrobeColor(chosen,i,input.value))return;
  if(!colorFrame){colorFrame=true;requestAnimationFrame(()=>{colorFrame=false;if(ready)render()})}
 };input.onchange=()=>{if(setWardrobeColor(chosen,i,input.value)&&ready)render()}});
 el("color-reset").onclick=()=>{resetWardrobeColor(chosen);update();if(ready)render()};
 for(const [key,control] of [["pattern",patternSelect],["print",printSelect],["placement",placementSelect]])control.onchange=()=>{
  if(setShirtDecoration(chosen,key,control.value)){update();if(ready)render()}
 };
 el("shirt-decoration-reset").onclick=()=>{resetShirtDecoration(chosen);update();if(ready)render()};
 update();
}
const denimTrim=document.createElement("canvas");
let denimBase,denimBaseSource;
function denimSheet(){
 const source=textureFor(fitted.pants);
 if(denimBase&&source===denimBaseSource)return denimBase;
 denimBaseSource=source;trouserCuts.clear();
 const s=source.width/400;
 denimBase=document.createElement("canvas");
 denimBase.width=denimBase.height=1440;
 const b=denimBase.getContext("2d");
 b.scale(3,3);
 // Cross-fade straight grain at the tile margins, keeping its direction.
 const tile=document.createElement("canvas");tile.width=tile.height=240;
 const t=tile.getContext("2d");
 t.drawImage(textileDecor?.denimPattern(fitted.pants)?textureFor(fitted.pants,true):source,40*s,295*s,43*s,51*s,0,0,240,240);
 t.globalCompositeOperation="destination-in";
 for(const axis of [[60,0],[0,60]]){
  const edge=t.createLinearGradient(0,0,...axis);
  edge.addColorStop(0,"transparent");edge.addColorStop(1,"white");
  t.fillStyle=edge;t.fillRect(0,0,240,240);
 }
 for(let y=-1;y<8;y++)for(let x=-2;x<8;x++)
  b.drawImage(tile,60*x+(y%2)*23,60*y,80,80);
 textileDecor?.paintDenimSheet(fitted.pants,denimBase);
 denimTrim.width=312;denimTrim.height=252;
 const c=denimTrim.getContext("2d");c.scale(3,3);
 c.drawImage(source,241*s,205*s,51*s,87*s,0,0,62,78);
 c.drawImage(source,54*s,205*s,34*s,87*s,61,0,43,78);
 const fade=c.createLinearGradient(0,0,0,84);
 fade.addColorStop(0,"white");fade.addColorStop(.38,"white");fade.addColorStop(.76,"transparent");
 c.globalCompositeOperation="destination-in";c.fillStyle=fade;c.fillRect(0,0,104,84);
 // Keep the entire pocket and its stitched edge above the fading yoke.
 c.globalCompositeOperation="source-over";c.beginPath();
 c.moveTo(9,37);c.lineTo(56,41);c.lineTo(50,74);
 c.quadraticCurveTo(29,82,9,71);c.closePath();c.clip();
 c.drawImage(source,239*s,247*s,48*s,47*s,9,37,47,40);
 return denimBase;
}
// Take matching cuts from one bolt of denim. The grain meets at y=80
// on a straight leg and pivots around that same point during flexion.
const trouserCuts=new Map();
function denimCut(near,lower){
 const sheet=denimSheet();
 const key=Number(near)*2+Number(lower);
 if(trouserCuts.has(key))return trouserCuts.get(key);
 const panel=document.createElement("canvas");
 panel.width=96*3;panel.height=136*3;
 const b=panel.getContext("2d");b.scale(3,3);
 const start=lower?48:0;
 b.drawImage(sheet,near?513:831,3*(150+start),288,408,0,0,96,136);
 const light=b.createLinearGradient(10,0,86,0);
 for(const [x,color] of [[0,"#09244391"],[.28,"#233e5d24"],[.63,"#a4c7e927"],[1,"#12294677"]])light.addColorStop(x,wardrobeTint(fitted.pants,0,color));
 b.fillStyle=light;b.fillRect(0,0,96,136);
 b.globalCompositeOperation="destination-in";
 function mask(x,y,stops){
  const g=b.createLinearGradient(0,0,x,y);
  for(const [at,value] of stops)g.addColorStop(at,"rgba(0,0,0,"+value+")");
  b.fillStyle=g;b.fillRect(0,0,96,136);
 }
 mask(96,0,[[0,0],[.17,1],[.83,1],[1,0]]);
 mask(0,136,lower?[[0,0],[.14,0],[.32,1],[.9,1],[1,0]]:[[0,0],[.20,0],[.43,1],[.72,1],[.95,0]]);
 trouserCuts.set(key,panel);return panel;
}
// The freestanding garment paintings include the back wall of an
// EMPTY waistband. On a dressed puppet that wall is behind its torso.
// Native atlas coordinates trace the actual near/front lip in each view.
// Mask only the garment layer; never paint substitute skin onto the body.
const bottomWaistEdges={
 "bottom-classic-v49":{
  front:[[165,61],[175,65],[195,76],[220,81],[245,85],[270,87],[295,87],[320,85],[345,82],[370,76],[395,68],[417,60],[428,59]],
  side:[[716,63],[728,66],[746,72],[765,75],[784,77],[805,77],[825,74],[836,68],[843,65]],
  back:[[1111,62],[1122,65],[1145,73],[1170,77],[1195,81],[1220,82],[1245,82],[1270,80],[1295,77],[1320,73],[1345,66],[1368,61],[1380,61]]
 },
 "bottom-loose-v49":{
  front:[[145,40],[157,43],[175,53],[200,60],[225,65],[250,67],[275,68],[300,68],[325,65],[350,60],[375,54],[400,44],[415,39]],
  side:[[681,39],[691,43],[710,49],[730,52],[750,54],[770,56],[790,55],[806,52],[817,47],[825,46]],
  back:[[1108,41],[1120,45],[1144,52],[1170,56],[1195,59],[1220,61],[1245,61],[1270,61],[1295,58],[1320,55],[1345,49],[1370,42],[1388,40]]
 },
 "bottom-leggings-v49":{
  front:[[190,55],[200,59],[225,68],[250,74],[275,77],[300,79],[325,79],[350,78],[375,74],[400,68],[425,60],[440,56],[449,55]],
  side:[[712,55],[722,58],[740,65],[760,69],[780,72],[800,73],[820,72],[837,67],[846,63]],
  back:[[1086,56],[1097,59],[1120,65],[1145,69],[1170,72],[1195,74],[1220,74],[1245,73],[1270,71],[1295,67],[1320,61],[1337,55],[1347,56]]
 }
};
const bottomSeatCache=new WeakMap();
function bottomSeatFrame(img,dir,rect,atlas){
 let cache=bottomSeatCache.get(img);
 if(!cache){cache=new Map();bottomSeatCache.set(img,cache)}
 if(cache.has(dir))return cache.get(dir);
 const [x,y,w,h]=rect,c=document.createElement("canvas");
 c.width=w;c.height=h;const g=c.getContext("2d");g.drawImage(img,x,y,w,h,0,0,w,h);
 // Preserve all painted details; only dissolve the hem of the seat into
 // the upper thigh fabric so the modular cut is not visible as shorts.
 g.globalCompositeOperation="destination-in";
 const fade=g.createLinearGradient(0,0,0,h);
 fade.addColorStop(0,"#fff");fade.addColorStop(.71,"#fff");
 fade.addColorStop(.88,"#ffffffb0");fade.addColorStop(1,"#ffffff00");
 g.fillStyle=fade;g.fillRect(0,0,w,h);
 const edge=bottomWaistEdges[atlas]?.[dir];
 if(edge){
  // Shape the visible edge with smooth tangent segments following the
  // painted transition between dark interior and the ribbed outer band.
  const p=[[x,y],...edge.map(([ex,ey],i)=>[ex,ey+(i===0||i===edge.length-1?0:2.5)]),[x+w,y]];
  g.beginPath();g.moveTo(0,0);
  for(let i=0;i<p.length-1;i++){
   const a=p[Math.max(0,i-1)],b=p[i],d=p[i+1],e=p[Math.min(i+2,p.length-1)];
   g.bezierCurveTo(b[0]-x+(d[0]-a[0])/6,b[1]-y+(d[1]-a[1])/6,
    d[0]-x-(e[0]-b[0])/6,d[1]-y-(e[1]-b[1])/6,d[0]-x,d[1]-y);
  }
  g.lineTo(w,h);g.lineTo(0,h);g.closePath();g.fillStyle="#fff";g.fill();
 }
 g.globalCompositeOperation="source-over";
 cache.set(dir,c);return c;
}
const sneakerShadow=new Map();
function shadedLeather(color){
 if(!sneakerShadow.has(color)){
  const shade=color.replace(/[0-9a-f]{2}/gi,h=>Math.round(parseInt(h,16)*.84).toString(16).padStart(2,"0"));
  sneakerShadow.set(color,shade);
  while(sneakerShadow.size>512)sneakerShadow.delete(sneakerShadow.keys().next().value);
 }
 return sneakerShadow.get(color);
}
// A brimmed hat has rear wings behind the head and a painted front lip.
// Build the visible hat in its own local canvas so the mask can NEVER erase
// pixels of the player's head/body or scene. The atlas lower row contains the
// unchanged alpha of the original shared head, not a second head illustration.
// Traces follow the actual painted LOWER edge of the stitched front lip,
// in the native cropped wizard sprite. The dark ellipse below it is the
// rear underside, not a second band to lay across the player's forehead.
// The back drawing shows a single visible rear-facing rim already.
const wizardBrimEdges={
 front:[[0,470],[25,475],[50,483],[75,482],[100,479],[125,472],[150,467],[175,458],[200,450],[225,445],[250,441],[275,436],[300,436],[325,437],[350,442],[375,443],[400,450],[425,457],[450,463],[475,470],[500,477],[525,477],[550,478],[575,469],[603,458]],
 side:[[0,490],[25,469],[50,482],[75,493],[100,495],[125,499],[150,498],[175,497],[200,495],[225,492],[250,485],[275,476],[300,470],[325,463],[350,455],[375,442],[400,437],[425,428],[450,424],[475,421],[500,419],[525,418],[550,415],[575,408],[608,395]]
};
function wizardFrontLip(g,view,sw,sh){
 const edge=wizardBrimEdges[view];if(!edge)return;
 g.beginPath();g.moveTo(0,0);g.lineTo(sw,0);
 // A midpoint spline makes one continuous lip, with no rectangular holes.
 const points=edge.slice().reverse();
 g.lineTo(...points[0]);
 for(let i=1;i<points.length-1;i++){
  const [x,y]=points[i],next=points[i+1];
  g.quadraticCurveTo(x,y,(x+next[0])/2,(y+next[1])/2);
 }
 g.lineTo(...points.at(-1));g.closePath();g.clip();
}
const brimmedHatCache=new WeakMap();
function brimmedHatFrame(item,view){
 const image=textureFor(item);if(!image)return null;
 let frames=brimmedHatCache.get(image);
 if(!frames){frames=new Map();brimmedHatCache.set(image,frames)}
 if(frames.has(view))return frames.get(view);
 const [sx,sy,sw,sh,x,y,w,h]=item.views[view],c=document.createElement("canvas");
 c.width=sw;c.height=sh;
 const g=c.getContext("2d");
 if(item.wizardBrim){
  g.save();wizardFrontLip(g,view,sw,sh);
  g.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);g.restore();
  frames.set(view,c);return c;
 }
 g.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
 // Only the rear portions of the brim are occluded. The ribbon, crown and
 // front lip remain in front. The right wing is the front in profile.
 g.save();g.scale(sw,sh);g.beginPath();
 g.moveTo(0,.52);g.lineTo(.15,.52);g.lineTo(.15,.66);
 g.lineTo(.12,.75);g.lineTo(0,.80);g.closePath();
 if(view!=="side"){
  g.moveTo(1,.52);g.lineTo(.85,.52);g.lineTo(.85,.66);
  g.lineTo(.88,.75);g.lineTo(1,.80);g.closePath();
 }
 g.clip();g.globalCompositeOperation="destination-out";
 g.drawImage(sourceFor(item.atlas),0,item.maskY||440,326,232,(-163-x)/w,-y/h,326/w,232/h);
 g.restore();
 frames.set(view,c);return c;
}
// Antennae originate below the scalp. Work on a small, reusable local
// transparent layer, not on the character canvas. The exact existing head
// alpha hides the painted attachment feet and never erases any body pixels.
// The side-view bases sit along the projected crown rather than across the
// forehead. The original source heads and animation tracks stay unchanged.
const antennaLayer=document.createElement("canvas");
antennaLayer.width=900;antennaLayer.height=660;
const antennaHeadLayer=document.createElement("canvas");
antennaHeadLayer.width=900;antennaHeadLayer.height=660;
const headAttachmentMasks=new WeakMap();
const headphoneBandLayer=document.createElement("canvas"),headphoneMaskLayer=document.createElement("canvas");
headphoneBandLayer.width=headphoneMaskLayer.width=396;
headphoneBandLayer.height=headphoneMaskLayer.height=492;
const headphoneBounds=[-60,-18,132,164];
function stampHeadAttachmentMask(view,frame,hx,hy,back,side,target=antennaHeadLayer,bounds=[-150,-160,300,220],headphone=false){
 const scale=3,[left,top,width,height]=bounds;
 // The alpha stamp is precomposited in its own equally sized layer.
 // This also avoids GPU-dependent clipping of a scaled, off-canvas image
 // during destination-out. Reuse an unchanged stamp during idle/same pose.
 const head=art["idle-"+(side?"profile":back?"back":"front")+"-head"];
 const walk=art["walk-joined-0"],original=view==="walk"?art["walk-joined-"+frame]:null;
 const dressed=worn.has("shirt")||worn.has("scarf");
 const key=[view,head,walk,original,dressed,view==="walk"?hx:0,view==="walk"?hy:0];
 const last=headAttachmentMasks.get(target);
 if(!last||key.some((value,i)=>value!==last[i])){
  const mask=target.getContext("2d");
  mask.setTransform(scale,0,0,scale,-left*scale,-top*scale);
  mask.clearRect(left,top,width,height);
  if(headphone){
   // The far half runs behind the round scalp; the visible near band
   // meets the crown on a curved boundary, never on a rectangular crop.
   mask.save();mask.beginPath();mask.moveTo(12,top);mask.lineTo(left+width,top);
   mask.lineTo(left+width,top+height);mask.lineTo(-12,top+height);
   mask.lineTo(-12,38);mask.bezierCurveTo(-12,24,-5,13,5,9);
   mask.quadraticCurveTo(12,6,12,top);mask.closePath();mask.clip();
  }
  if(view==="walk"){
   // A walk frame has its own baked crown silhouette. The dressed head
   // is additionally composited at hx/hy by dress(), so hide both.
   if(original)mask.drawImage(original,0,0,326,232,-163-hx,-hy,326,232);
   if(walk&&(dressed||!original))mask.drawImage(walk,0,0,326,232,-163,-1,326,232);
   else if(!original&&head)mask.drawImage(head,-163,0,326,512);
  }else if(view==="leap"&&walk){
   mask.drawImage(walk,0,0,326,232,-163,0,326,232);
   if(dressed)mask.drawImage(walk,0,0,326,232,-163,-1,326,232);
  }else if(head)mask.drawImage(head,-163,0,326,512);
  else if(walk)mask.drawImage(walk,0,0,326,232,-163,0,326,232);
  if(headphone)mask.restore();
  headAttachmentMasks.set(target,key);
 }
}
// Exact profile projects the left/right pair onto the same crown axis.
 // Draw the far member first and keep its slight depth offset + sway linked
 // to the near member. Do not spread the roots or mirror the curves into a V.
function profilePair(j,phase,height){
 return {ax:j===0?-7:0,ay:j===0?42:49,h:height-(j===0?3:0),
  angle:-.045+.038*Math.sin(phase)+(j===0?-.028:.010)+.012*Math.sin(phase+j*.7)};
}
function bunnyEarFrame(ctx,item,view,frame,hx,hy,ms,back,side){
 const img=textureFor(item);if(!img)return;
 const scale=3,left=-150,top=-160,width=300,height=220;
 const g=antennaLayer.getContext("2d");
 g.setTransform(scale,0,0,scale,-left*scale,-top*scale);
 g.clearRect(left,top,width,height);
 const phase=tracks[view]?2*Math.PI*frame/tracks[view].length:(ms%3600)*Math.PI*2/3600;
 const [sx,sy,sw,sh,base]=item.ears[back?"back":side?"side":"front"];
 // A tapered root extends safely inside the original scalp. The original
 // alpha stamp, shared with the antennae, hides it rather than painting skin.
 for(let j=0;j<2;j++){
  const d=j===0?-1:1;
  const {ax,ay,h,angle}=side?profilePair(j,phase,182):{ax:d*56,ay:58,h:182,angle:d*.17+.055*Math.sin(phase+j*1.6)};
  const w=h*sw/sh;
  g.save();g.translate(ax,ay);g.rotate(angle);
  // Only front/rear show lateral symmetry. Both profile ears face forward.
  if(!side&&j===0)g.scale(-1,1);
  g.drawImage(img,sx,sy,sw,sh,-base*w,-h+5,w,h);g.restore();
 }
 stampHeadAttachmentMask(view,frame,hx,hy,back,side);
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="destination-out";
 g.drawImage(antennaHeadLayer,0,0);g.globalCompositeOperation="source-over";
 ctx.drawImage(antennaLayer,hx+left,hy+top,width,height);
}
function headphoneFrame(ctx,item,view,frame,hx,hy,side){
 const img=textureFor(item);if(!img)return;
 const {arch,edge,outer}=item.pieces;
 ctx.save();ctx.translate(hx,hy);
 if(side){
  // Viewed along the axis of the headband: project its near half, then cover
  // the lower end with the actual outside of the near earcup. No second cup
  // or cushion hole is drawn on the face.
  const scale=3,[left,top,width,height]=headphoneBounds;
  const g=headphoneBandLayer.getContext("2d");
  g.setTransform(scale,0,0,scale,-left*scale,-top*scale);
  g.clearRect(left,top,width,height);
  g.drawImage(img,...arch,-48,-8,110,142);
  stampHeadAttachmentMask(view,frame,hx,hy,false,true,headphoneMaskLayer,headphoneBounds,true);
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="destination-out";
  g.drawImage(headphoneMaskLayer,0,0);g.globalCompositeOperation="source-over";
  ctx.drawImage(headphoneBandLayer,left,top,width,height);
  ctx.drawImage(img,...outer,-77,65,75,108);
 }else{
  // Full bridge and two independently placed edge-on pads. The bridge's
  // empty interior is transparent, not a new layer of skin or fake shadow.
  ctx.drawImage(img,...arch,-128,-10,256,156);
  ctx.drawImage(img,...edge,-143,64,45,112);
  ctx.save();ctx.translate(143,64);ctx.scale(-1,1);
  ctx.drawImage(img,...edge,0,0,45,112);ctx.restore();
 }
 ctx.restore();
}
function antennaFrame(ctx,item,view,frame,hx,hy,ms,back,side){
 const image=textureFor(item);if(!image)return;
 const scale=3,left=-150,top=-160,width=300,height=220;
 const g=antennaLayer.getContext("2d");
 g.setTransform(scale,0,0,scale,-left*scale,-top*scale);
 g.clearRect(left,top,width,height);
 const group=back?4:side?2:0;
 const phase=tracks[view]?2*Math.PI*frame/tracks[view].length:(ms%3600)*Math.PI*2/3600;
 for(let j=0;j<2;j++){
  // A round stem needs no new side-only paint: project the existing profile
  // stem twice in depth, both curving in the same direction.
  const [sx,sy,sw,sh,base]=item.stems[group+(side?0:j)];
  const p=phase*(view==="walk"?2:1);
  const {ax,ay,h,angle}=side?profilePair(j,p,160):{ax:j===0?-59:59,ay:52,h:170,angle:.075*Math.sin(p+j*1.6)};
  const w=h*sw/sh;
  // All feet are safely INSIDE the actual head, even during sway.
  g.save();g.translate(ax,ay);g.rotate(angle);
  g.drawImage(image,sx,sy,sw,sh,-base*w,-h+3,w,h);g.restore();
 }
 stampHeadAttachmentMask(view,frame,hx,hy,back,side);
 g.setTransform(1,0,0,1,0,0);
 g.globalCompositeOperation="destination-out";
 g.drawImage(antennaHeadLayer,0,0);
 g.globalCompositeOperation="source-over";
 ctx.drawImage(antennaLayer,hx+left,hy+top,width,height);
}
// Distal forefoot is a smooth articulated extension of one continuous shoe.
function shoeForefoot(u,v,roll,scale=1){
 if(u>12)u=12+(u-12)*scale;
 const t=Math.max(0,Math.min(1,(u-18)/20)),a=roll*t*t*(3-2*t);
 const dx=u-30,dy=v-22;
 return [u+dx*(Math.cos(a)-1)+dy*Math.sin(a),v+dy*(Math.cos(a)-1)-dx*Math.sin(a)];
}
// Wrist anchor is proximal to the original hand center. Foreshortened
// ladder poses shorten the offset, not the underlying arm or animation.
function watchPlacement(path){
 const [,elbow,hand]=path,dx=hand[0]-elbow[0],dy=hand[1]-elbow[1];
 const length=Math.hypot(dx,dy),offset=Math.min(15,length*.4),q=length?offset/length:0;
 return {x:hand[0]-dx*q,y:hand[1]-dy*q,angle:Math.atan2(-dx,dy),width:Math.max(13,Math.min(18,15+length*.055))};
}
function paintWatch(ctx,item,pose){
 const {x,y,angle,width:w}=pose;
 const ink=(i,hex)=>wardrobeTint(item,i,hex);
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const strap=ctx.createLinearGradient(-w,0,w,0);
 strap.addColorStop(0,ink(0,"#382b26"));strap.addColorStop(.28,ink(0,"#a07954"));
 strap.addColorStop(.65,ink(0,"#78533f"));strap.addColorStop(1,ink(0,"#4b322b"));
 ctx.beginPath();ctx.roundRect(-w,-5.7,w*2,11.4,4);ctx.fillStyle=strap;ctx.fill();
 ctx.strokeStyle=ink(0,"#392b26b8");ctx.lineWidth=1;ctx.stroke();
 ctx.strokeStyle=ink(0,"#dbaf7a88");ctx.lineWidth=.85;ctx.setLineDash([2,1.5]);
 for(const y of [-3.6,3.6]){ctx.beginPath();ctx.moveTo(-w+2,y);ctx.lineTo(w-2,y);ctx.stroke()}
 ctx.setLineDash([]);
 const ring=ctx.createLinearGradient(-10,-9,10,9);
 ring.addColorStop(0,"#f1d8a2");ring.addColorStop(.46,"#ad8452");ring.addColorStop(.72,"#f7e3b2");ring.addColorStop(1,"#68503a");
 ctx.fillStyle="#67492f";ctx.beginPath();ctx.roundRect(9,-2.5,4,5,1.3);ctx.fill();
 ctx.beginPath();ctx.ellipse(0,0,10.5,10,0,0,Math.PI*2);ctx.fillStyle=ring;ctx.fill();
 ctx.beginPath();ctx.ellipse(0,0,8.2,7.8,0,0,Math.PI*2);
 const dial=ctx.createLinearGradient(0,-8,0,8);
 dial.addColorStop(0,ink(1,"#fff4d5"));dial.addColorStop(1,ink(1,"#bca78d"));ctx.fillStyle=dial;ctx.fill();
 ctx.strokeStyle="#594735";ctx.lineWidth=.8;ctx.stroke();
 ctx.strokeStyle="#3b3d39";ctx.lineWidth=.85;ctx.lineCap="round";
 for(let j=0;j<4;j++){const a=j*Math.PI/2;ctx.beginPath();ctx.moveTo(Math.sin(a)*5.4,Math.cos(a)*5.2);ctx.lineTo(Math.sin(a)*6.5,Math.cos(a)*6.3);ctx.stroke()}
 ctx.beginPath();ctx.moveTo(-2.8,-3.3);ctx.lineTo(0,0);ctx.lineTo(4,-1.7);ctx.lineWidth=1.15;ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,1.15,0,Math.PI*2);ctx.fillStyle="#82572f";ctx.fill();
 ctx.restore();
}
// The profile pendant lies at the anterior contour, where the chest turns
// away from the viewer. It is an edge-on piece, not a squeezed front view.
function bareChestEdge(y){return 32+Math.max(0,y)*.16}
function profileChestEdge(y,shape){
 const {long,shoulder,waist,span,width,right,bottom}=shape;
 const bez=(t,a,b,c,d)=>{const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d};
 let lo=0,hi=1;
 for(let i=0;i<18;i++){const t=(lo+hi)/2;if(bez(t,long?5:-19,4,span*.68,bottom)<y)lo=t;else hi=t}
 return bez((lo+hi)/2,shoulder+(long?4:0),shoulder+9,waist+width-4,right);
}
function paintProfileNecklace(ctx,item,tx,ty,tilt,edge){
 const ink=(i,hex)=>wardrobeTint(item,i,hex);
 ctx.save();ctx.translate(tx,ty);ctx.rotate(tilt);ctx.lineCap="round";
 const y=31,x=edge(y)-1.4;
 // One visible strand from the side/nape of the neck to the anterior
 // edge. The far strand lies on the opposite side and is not drawn.
 const curve=()=>{ctx.beginPath();ctx.moveTo(-26,-23);ctx.bezierCurveTo(-15,-8,x-22,y-8,x,y)};
 curve();ctx.strokeStyle=ink(0,"#684922b0");ctx.lineWidth=4.4;ctx.stroke();
 curve();ctx.strokeStyle=ink(0,"#d2a554");ctx.lineWidth=2.9;ctx.stroke();
 curve();ctx.strokeStyle=ink(0,"#ffdf95");ctx.lineWidth=1.05;ctx.setLineDash([1.5,3.8]);ctx.stroke();ctx.setLineDash([]);
 // Edge-on bail, gold backing against the chest, narrow outward gem
 // facet. The inner edge follows the actual chest curve; only the real
 // thickness of the setting projects past the silhouette.
 const ex=(dy,offset)=>edge(y+dy)+offset;
 ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(ex(3,1),y+3,ex(6,-.6),y+6);
 ctx.strokeStyle=ink(0,"#e8bd6b");ctx.lineWidth=1.9;ctx.stroke();
 ctx.beginPath();ctx.moveTo(ex(5,-.4),y+5);
 ctx.bezierCurveTo(ex(11,2.1),y+9,ex(15,4.0),y+14,ex(16,3.4),y+17);
 ctx.quadraticCurveTo(ex(21,2.0),y+21,ex(22,-.8),y+22);
 ctx.bezierCurveTo(ex(18,-2.5),y+18,ex(10,-2.2),y+10,ex(5,-.4),y+5);ctx.closePath();
 const gem=ctx.createLinearGradient(ex(10,-2),y+7,ex(14,4),y+18);
 gem.addColorStop(0,ink(1,"#164b57"));gem.addColorStop(.56,ink(1,"#287c87"));gem.addColorStop(1,ink(1,"#74c5c7"));
 ctx.fillStyle=gem;ctx.fill();ctx.strokeStyle=ink(0,"#d4ad61");ctx.lineWidth=1.15;ctx.stroke();
 // A narrow bevel reflection, never a face-on drop highlight.
 ctx.beginPath();ctx.moveTo(ex(10,1.3),y+10);ctx.quadraticCurveTo(ex(15,2.8),y+15,ex(17,2.1),y+17);
 ctx.strokeStyle="#ffffff55";ctx.lineWidth=.7;ctx.stroke();ctx.restore();
}
function paintNecklace(ctx,item,tx,ty,tilt,side,back,edge=bareChestEdge){
 if(side&&!back)return paintProfileNecklace(ctx,item,tx,ty,tilt,edge);
 const ink=(i,hex)=>wardrobeTint(item,i,hex);
 ctx.save();ctx.translate(tx,ty);ctx.rotate(tilt);
 // A short necklace has its back loop under the head and its pendant on
 // the chest; the rear shows only the shallow chain and its clasp.
 const pts=back?[-33,-7,0,18,33,-7]:[-36,-9,0,79,36,-9];
 const [x0,y0,cx,cy,x1,y1]=pts;
 const curve=()=>{ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(cx,cy,x1,y1)};
 ctx.lineCap="round";curve();ctx.strokeStyle=ink(0,"#684922b0");ctx.lineWidth=5.1;ctx.stroke();
 curve();ctx.strokeStyle=ink(0,"#d2a554");ctx.lineWidth=3.35;ctx.stroke();
 curve();ctx.strokeStyle=ink(0,"#ffdf95");ctx.lineWidth=1.35;ctx.setLineDash([1.7,4.2]);ctx.stroke();ctx.setLineDash([]);
 const x=(x0+2*cx+x1)/4,y=(y0+2*cy+y1)/4;
 if(back){
  ctx.fillStyle=ink(0,"#f6d083");ctx.beginPath();ctx.roundRect(x-4,y-2,8,4,1.7);ctx.fill();
 }else{
  ctx.strokeStyle=ink(0,"#e8bd6b");ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y+3,2.1,3.2,0,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x,y+5);ctx.bezierCurveTo(x+10,y+13,x+8,y+22,x,y+23);ctx.bezierCurveTo(x-8,y+22,x-10,y+13,x,y+5);ctx.closePath();
  const gem=ctx.createLinearGradient(x-6,y+7,x+7,y+23);gem.addColorStop(0,ink(1,"#74c5c7"));gem.addColorStop(.55,ink(1,"#287c87"));gem.addColorStop(1,ink(1,"#144756"));
  ctx.fillStyle=gem;ctx.fill();ctx.strokeStyle=ink(0,"#e1ba71");ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.ellipse(x-2.6,y+12,1.45,3.1,.5,0,Math.PI*2);ctx.fillStyle="#ffffff55";ctx.fill();
 }
 ctx.restore();
}
function dress(ctx,view,frame,breath,ms,layer="both"){
 if(!worn.size)return;
 const climbing=view==="ladder",back=view==="back"||climbing,side=!back&&view!=="front",dy=-8*breath;
 const restArm=d=>[[43*d,256+dy],[64*d,309+dy],[68*d,363+dy]];
 const restLeg=d=>[[30*d,330],[43*d,403],[43*d,482],[50*d,488]];
 const restSpine=[[0,244+dy],[0,295+dy],[0,325+dy]];
 const [farArm,farLeg,nearLeg,arm,spine]=tracks[view]?.[frame]??(side?
 [[[9,257],[26,307],[44,355]],[[5,328],[22,402],[36,482],[59,488]],[[-10,326],[-12,402],[-23,482],[1,488]],[[-5,258+dy],[-23,317+dy],[-19,369+dy]],[[0,244],[-1,296],[-3,323]]]:
 [restArm(-1),restLeg(-1),restLeg(1),restArm(1),restSpine]);
 const [hx,hy]=jumpHeads[view]?.[frame]??[0,view==="walk"?spine[0][1]-245:-5*breath];
 const [tx,ty]=spine[0],[px,py]=spine[2];
 function patch(id,sx,sy,w,h,x,y,dw,dh){
  const img=typeof id==="string"?sourceFor(id):textureFor(id);if(!img)return;const u=img.width/400;
  ctx.drawImage(img,sx*u,sy*u,w*u,h*u,x,y,dw,dh);
 }
 function local(x,y,r,paint){ctx.save();ctx.translate(x,y);ctx.rotate(r);paint();ctx.restore()}
 const angle=(a,b)=>Math.atan2(a[0]-b[0],b[1]-a[1]);
 const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Capture the visible arm before adding the fabric below it.
 const chain=worn.has("scarf")&&fitted.scarf.chain;
 const watch=worn.has("watch")?fitted.watch:null;
 const original=ctx.canvas;
 const mask=armMask;
 const scale=ctx.getTransform().a;
 const u=Math.abs(scale);
 if(layer!=="body"&&layer!=="far"&&side&&(worn.has("pants")||worn.has("shirt")||chain)){
  if(mask.width!==420*u){mask.width=420*u;mask.height=512*u}
  const c=mask.getContext("2d"),matrix=ctx.getTransform();
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,mask.width,mask.height);c.globalCompositeOperation="source-over";c.setTransform(u,0,0,u,210*u,0);c.lineCap=c.lineJoin="round";
  c.beginPath();for(const pt of arm)c.lineTo(...pt);c.lineWidth=38;c.stroke();
  c.globalCompositeOperation="source-in";
  c.setTransform(Math.sign(scale),0,0,1,scale<0?420*u:0,0);
  c.drawImage(original,matrix.e-210*u,matrix.f,420*u,512*u,0,0,420*u,512*u);
 }
 function shoeAngle(leg){
  const [x,y]=leg[2],toe=leg[3];
  const pitch=Math.atan2(toe[1]-y-6,toe[0]-x);
  // Keep the tip above the ground during the roll through toe-off.
  if(view!=="walk")return pitch;
  const clearance=Math.max(0,482-y);
  return Math.min(pitch,Math.asin(Math.min(1,clearance/54)));
 }
 function shoePose(leg){
  const [x,y]=leg[2],pitch=side?shoeAngle(leg):0;
  if(fitted.boots.open){
   // The actual bare foot is still visible. Match its original position,
   // not the virtual closed-shoe toe-off pivot or a replacement skin shape.
   let p=side&&view!=="side"?Math.atan2(leg[3][1]-y-6,leg[3][0]-x):0;
   const free=["swim","tread","grip","brake","reach","ascent"].includes(view);
   const maxY=q=>Math.max(...[[-23,22],[27,23],[49,19]].map(([u,v])=>y+u*Math.sin(q)+v*Math.cos(q)));
   if(side&&!free&&maxY(p)>505.5){let lo=0,hi=1;for(let i=0;i<12;i++){const m=(lo+hi)/2;if(maxY(p*m)<=505.5)lo=m;else hi=m}p*=lo}
   return {x,y,pitch:p,roll:0,foreScale:1};
  }
  if(!side||view==="side"||view==="ice")return {x,y,pitch:0,roll:0};
  if(view!=="walk"){
   // The original toe track determines the actual foot direction. Keep the
   // heel/collar on the anatomical ankle even when the shin folds across it.
   // Tilting the whole sneaker towards the shin or lifting it to the floor
   // left exposed feet in crawl, snow, slime and the landing sequences.
   const delta=angle(leg[1],leg[2])-pitch;
   const free=["swim","tread","grip","brake","reach","ascent"].includes(view);
   const roll=Math.min(.18,Math.max(0,Math.sin(delta))*.16)*fitted.boots.bend;
   const desired=pitch+roll*.35;
   const clearance=504-y;
   const fitAt=rear=>{
    const span=Math.max(0,Math.sin(rear));
    const foreScale=free||fitted.boots.rigid||span<.12?1:Math.max(.70,Math.min(1,(clearance-22*Math.cos(rear))/(56*span)));
    // Include the actual silhouette's heel, flex line and toe instead of
    // shifting the ankle by an approximate bounding box. Bézier control
    // points bound the sole, so this is deliberately conservative.
    const bottom=Math.max(...[[-30,23],[-25,22],[0,22],[30,22],[42,22],[49,21],[56,19],[61,12]].map(([u,v])=>{
     const [a,b]=shoeForefoot(u,v,roll,foreScale);
     return a*Math.sin(rear)+b*Math.cos(rear);
    }));
    return {rear,foreScale,bottom};
   };
   let pose=fitAt(desired);
   if(!free&&y+pose.bottom>505.5){
    // Ease toward the level contact state rather than bending a shoe
    // through the floor. The toe stays in the same contiguous silhouette.
    let lo=0,hi=1;
    for(let i=0;i<12;i++){
     const mid=(lo+hi)/2;
     if(y+fitAt(desired*mid).bottom<=505.5)lo=mid;else hi=mid;
    }
    pose=fitAt(desired*lo);
   }
   return {x,y,pitch:pose.rear,roll,foreScale:pose.foreScale};
  }
  const phase=(frame+(leg===farLeg?12:0))%24;
  const roll=fitted.boots.bend*([0,5,13,22,28,29,25,15,5,0][phase-8]||0)*Math.PI/180;
  if(!roll)return {x,y,pitch,roll};
  // Rotate about the forefoot. The toe stays level through push-off.
  const tip=phase<=13?0:pitch*(phase-13)/4;
  const rear=tip+roll;
  const soleY=phase<=13?504:y+22*Math.cos(tip)+54*Math.sin(tip);
  return {x:x+30*(1-Math.cos(rear))+22*Math.sin(rear),
          y:soleY-24*Math.sin(tip)-30*Math.sin(rear)-22*Math.cos(rear),
          pitch:rear,roll};
 }
 function denimHem(leg,boots){
  const [hip,knee,ankle]=leg;
  const thigh=angle(hip,knee),shin=angle(knee,ankle),h=length(knee,ankle);
  const fold=Math.abs(Math.sin(shin-thigh));
  const lift=boots?Math.min(h*.42,fitted.pants.shoeOverlap+2*fold):0;
  // Follow the boot collar at the hem, easing into the calf higher up.
  const pose=boots?shoePose(leg):null;
  const pitch=boots?pose.pitch:shin;
  const delta=Math.atan2(Math.sin(shin-pitch),Math.cos(shin-pitch));
  const hemAngle=boots?pitch+.19*delta:shin;
  const drift=15*Math.sin(delta);
  const cuff=(u,v=0)=>[(boots?pose.x:ankle[0])+Math.cos(hemAngle)*(u+drift)+Math.sin(hemAngle)*(lift-v),
                       (boots?pose.y:ankle[1])+Math.sin(hemAngle)*(u+drift)-Math.cos(hemAngle)*(lift-v)];
  return {lift,hemAngle,cuff};
 }
 function boot(leg){
  const {x,y,pitch,roll,foreScale=1}=shoePose(leg);
  const ankleY=y;
  const jeansOn=worn.has("pants")&&!fitted.pants.short;
  const paintedOn=jeansOn&&fitted.pants.paintedBottom;
  ctx.save();
  if(side&&leg===farLeg&&layer==="both"&&!jeansOn){
   ctx.beginPath();ctx.rect(-500,-600,1050,1300);
   foregroundShin(ctx,nearLeg);
   ctx.clip("evenodd");
  }
  if(side&&jeansOn&&!paintedOn&&!fitted.boots.open&&!fitted.boots.tall&&!fitted.boots.rigid){
   // Only the part beneath the actual curved cuff can be visible.
   // Inset the endpoints so the collar and bow cannot peek out at the sides.
   const {cuff}=denimHem(leg,true);
   const solePoint=(u,v)=>[x+Math.cos(pitch)*u-Math.sin(pitch)*v,
                           ankleY+Math.sin(pitch)*u+Math.cos(pitch)*v];
   ctx.beginPath();
   ctx.moveTo(...cuff(-25,-1));
   ctx.quadraticCurveTo(...cuff(-1,6),...cuff(23,-1));
   ctx.bezierCurveTo(...cuff(23,7),...solePoint(35,-13-10*roll),...solePoint(76,-11-65*roll));
   ctx.lineTo(...solePoint(76,30));ctx.lineTo(...solePoint(-32,30));
   ctx.lineTo(...solePoint(-32,-6));
   ctx.quadraticCurveTo(...cuff(-25,7),...cuff(-25,-1));
   ctx.closePath();ctx.clip();
  }
  if(fitted.boots.tall){
   const item=fitted.boots,ink=c=>wardrobeTint(item,0,c),detail=c=>wardrobeTint(item,1,c);
   const shin=side||climbing?angle(leg[1],leg[2]):0;
   const shaft=Math.min(68,Math.max(46,length(leg[1],leg[2])*.81));
   local(...leg[2],shin,()=>{
    const shade=ctx.createLinearGradient(-28,-20,28,-20);
    const colors=["#9a681e","#e8bc5c","#d6a53c","#ad7822"];
    colors.forEach((c,i)=>shade.addColorStop(i/3,ink(c)));
    ctx.beginPath();ctx.moveTo(-26,-shaft);ctx.quadraticCurveTo(0,-shaft-5,26,-shaft);
    ctx.bezierCurveTo(29,-shaft+19,22,-18,24,3);ctx.quadraticCurveTo(0,12,-24,3);
    ctx.bezierCurveTo(-22,-18,-29,-shaft+19,-26,-shaft);ctx.closePath();ctx.fillStyle=shade;ctx.fill();
    ctx.strokeStyle=detail("#354b40");ctx.lineWidth=7;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(-24,-shaft+1);ctx.quadraticCurveTo(0,-shaft+5,24,-shaft+1);ctx.stroke();
    ctx.strokeStyle=detail("#8b9b81");ctx.lineWidth=2;ctx.stroke();
    ctx.strokeStyle=ink("#f7d884aa");ctx.lineWidth=2.2;
    ctx.beginPath();ctx.moveTo(-15,-shaft+10);ctx.quadraticCurveTo(-14,-shaft*.55,-16,-16);ctx.stroke();
    ctx.strokeStyle=ink("#9d6d2d90");ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(19,-shaft+9);ctx.quadraticCurveTo(18,-shaft*.5,19,-9);ctx.stroke();
    // Small embossed patch and the actual shaft seam.
    if(!back){ctx.fillStyle=detail("#526b5c");ctx.beginPath();ctx.roundRect(-8,-shaft+15,16,12,3);ctx.fill();
     ctx.strokeStyle=detail("#a5b29a");ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-4,-shaft+21);ctx.lineTo(4,-shaft+21);ctx.stroke()}
   });
  }
  local(x,y,pitch,()=>{
   // Bind the collar to the shin, the counter to the ankle and the
   // forefoot to the flex line. Each panel stays a single closed path.
   const delta=angle(leg[1],leg[2])-pitch;
   const tilt=side&&!jeansOn?Math.max(-.88,Math.min(.88,Math.atan2(Math.sin(delta),Math.cos(delta)))):0;
   const mix=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
   const shin=pitch+tilt;
   const shift=jeansOn?0:Math.max(-10,Math.min(10,
    (leg[2][0]-x)*Math.cos(shin)+(leg[2][1]-y)*Math.sin(shin)));
   function point(u,v){
    if(fitted.boots.low&&v<0)v*=.81;
    if(u>12)u=12+(u-12)*foreScale;
    u+=shift*mix((-v+4)/25)*(1-mix((u-8)/22));
    const t=tilt*mix((-v-3)/26)*(1-mix((u-17)/17));
    const [fx,fy]=shoeForefoot(u,v,roll);
    return [fx+u*(Math.cos(t)-1)-v*Math.sin(t),fy+v*(Math.cos(t)-1)+u*Math.sin(t)];
   }
   function grad(x1,y1,x2,y2,...colors){
    const g=ctx.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),
     side&&leg===farLeg?shadedLeather(c):c));return g;
   }
   function path(...rows){
    ctx.beginPath();
    for(let i=0;i<rows.length;i++){
     const r=rows[i];
     if(!i)ctx.moveTo(...point(...r));
     else if(r.length===2)ctx.lineTo(...point(...r));
     else if(r.length===4)ctx.quadraticCurveTo(...point(...r),...point(...r.slice(2)));
     else ctx.bezierCurveTo(...point(...r),...point(...r.slice(2)),...point(...r.slice(4)));
    }
   }
   function line(c,w,...rows){path(...rows);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
   function panel(c,...rows){path(...rows);ctx.closePath();ctx.fillStyle=c;ctx.fill()}
   const upperInk=hex=>wardrobeTint(fitted.boots,0,hex),detailInk=hex=>wardrobeTint(fitted.boots,1,hex);
   function stitch(...rows){ctx.setLineDash([1.5,1.35]);line(detailInk("#efcb90"),.62,...rows);ctx.setLineDash([])}
   ctx.lineJoin=ctx.lineCap="round";
   const upper=grad(-20,-34,5,12,...fitted.boots.upper.map(upperInk));
   const trim=grad(-15,-27,4,12,...fitted.boots.trim.map(upperInk));
   const gold=grad(0,-29,0,9,...fitted.boots.accent.map(detailInk));
   const cream=grad(0,-12,0,21,"#fff8df","#ffebc5","#c89a66");
   function lace(u,v,z,w){
    line("#122432",4,[u,v],[u+2,v+2],[z,w]);
    line(detailInk("#efd2a1"),2.9,[u,v],[u+2,v+2],[z,w]);
    line(detailInk("#fff9df"),1,[u,v-.6],[z,w-.6]);
   }
   if(fitted.boots.style){
    const type=fitted.boots.style;
    const edge=grad(0,10,0,24,...fitted.boots.accent.map(detailInk));
    const bright=detailInk(fitted.boots.accent[0]),dark=detailInk(fitted.boots.accent.at(-1));
    const outline=upperInk(fitted.boots.trim.at(-1));
    const glossy=upperInk(fitted.boots.upper[2]);
    const front=!side&&!back;
    if(type==="slide"||type==="flip"){
     // Real bare skin remains underneath this open footwear. Only the sole
     // and material straps are painted, never a fake skin/foot texture.
     if(side){
      panel(dark,[-24,16],[-16,22,10,23,29,23],[43,23,49,22,51,17],[50,15,43,15,31,17],[-14,16],[-24,16]);
      panel(edge,[-24,13],[-18,17,5,17,29,17],[43,18,50,13,51,17],[50,21,44,21,31,21],[-15,21],[-24,19,-25,17,-24,13]);
      line(bright,1.3,[-20,17],[8,19,30,18],[47,16]);
      if(type==="slide"){
       panel(outline,[2,14],[1,1,6,-8,14,-10],[21,-12,28,-8,29,-4],[29,2,28,8,29,14],[18,16,8,16,2,14]);
       panel(upper,[5,13],[4,2,9,-6,15,-8],[21,-10,25,-7,26,-3],[26,2,25,8,26,13],[16,15,9,15,5,13]);
       line(glossy,1.6,[8,8],[10,-4,21,-7]);stitch([13,-7],[23,-9,25,-1]);
       line(detailInk(fitted.boots.accent[0]),2.4,[10,12],[18,13,23,12]);
      }else{
       line(outline,7,[0,14],[9,1,29,-5],[38,12]);line(upper,4.7,[0,13],[12,0,29,-5],[38,12]);
       line(glossy,1.2,[3,10],[13,1,27,-4]);
       panel(gold,[27,-7],[32,-7],[34,-3],[29,-1],[26,-4]);
      }
     }else{
      panel(dark,[-26,14],[-22,23,22,23,26,14],[24,22,16,22,0,22],[-16,22,-24,22,-26,14]);
      panel(edge,[-26,13],[-23,19,23,19,26,13],[26,19,19,22,0,22],[-19,22,-25,20,-26,13]);
      line(bright,1.2,[-23,18],[0,21,23,18]);
      if(front){
       if(type==="slide"){
        panel(outline,[-25,-4],[-25,-12,-10,-17,0,-17],[12,-17,25,-12,25,-4],[24,4],[0,8,-24,4]);
        panel(upper,[-22,-4],[-21,-11,0,-14],[21,-11,22,-4],[21,2],[0,5,-21,2]);
        line(glossy,1.4,[-19,-7],[0,-13,19,-7]);stitch([-18,1],[0,4,18,1]);
       }else{
        line(outline,7,[-23,6],[-15,-4,0,9],[15,-4,23,6]);
        line(upper,4.7,[-23,6],[-15,-4,0,9],[15,-4,23,6]);
        line(glossy,1.2,[-20,4],[-12,-2,-1,7]);line(bright,2,[0,8],[0,14]);
       }
      }else{
       // From behind the heel is uncovered; side ends of the straps only.
       if(type==="slide"){panel(upper,[-25,4],[-19,-2,-18,2,-18,11],[-25,13]);panel(upper,[25,4],[19,-2,18,2,18,11],[25,13])}
       else{line(upper,4,[-25,10],[-18,3]);line(upper,4,[25,10],[18,3])}
      }
     }
     return;
    }
    if(type==="ice"||type==="roller"){
     // Rigid boot, compact chassis: blade or wheels occupy the height of
     // the original sole. The upper is attached at the same ankle.
     const metal=grad(0,7,0,24,"#a4b1b7","#e8e9de","#74838d","#475760");
     const base=grad(0,-7,0,10,"#5b4b42","#a58d6c","#4e3b2e");
     const cuff=grad(-25,-40,26,-15,...fitted.boots.upper.map(upperInk));
     if(side){
      panel(cuff,[-26,4],[-29,-8,-27,-25,-25,-41],[-10,-37,10,-38,22,-42],[27,-37,24,-25,32,-16],[39,-10,53,-15,57,-6],[61,1,56,9,48,9],[10,10,-17,9,-26,4]);
      panel(trim,[-26,3],[-28,-11,-19,-22,-17,-26],[-11,-16,-8,-8,-5,7]);
      panel(gold,[9,-31],[17,-40,23,-39,25,-31],[28,-20,36,-13,40,-10],[34,0,30,7,27,7],[28,-5,10,-19,9,-31]);
      line(outline,3,[-24,-40],[-8,-35,20,-40]);line(glossy,1.4,[-22,-42],[-8,-37,20,-41]);
      stitch([-20,-25],[-12,-17,-10,5]);stitch([13,-30],[21,-14,31,-7]);
      for(let j=0;j<4;j++)lace(14+j*4,-30+j*6,24+j*4,-32+j*6);
      panel(upper,[39,5],[42,-4,47,-8,52,-7],[60,-6,57,4,52,7],[45,9,40,7,39,5]);
      line(glossy,1.5,[40,-2],[48,-8,54,-5]);
      panel(base,[-27,3],[-5,6,36,5,57,2],[60,8,52,10,36,10],[-16,11,-26,9,-27,3]);
      line("#d8c6aa",1.3,[-25,6],[3,9,35,8],[53,5]);
      if(type==="ice"){
       panel("#596a72",[-15,9],[-8,9],[-6,18],[-13,19]);
       panel("#596a72",[32,9],[40,8],[43,17],[34,18]);
       panel(metal,[-23,18],[-7,19,34,18,52,16],[57,13,60,12,60,15],[58,20,50,22,40,22],[-14,22,-23,21,-23,18]);
       line("#eff6f4",1.1,[-19,19],[15,21,49,19],[58,15]);
       line("#657581",1.5,[-20,21],[10,22,40,21],[51,20]);for(let k=0;k<3;k++)line("#53616c",.8,[57-k*2,15+k*2],[61-k*2,16+k*2]);
      }else{
       panel(metal,[-21,9],[45,9],[42,13],[-20,13]);
       for(const u of [-12,40]){
        panel(dark,[u-10,15],[u-10,6,u+10,6,u+10,15],[u+10,23,u-10,23,u-10,15]);
        panel(edge,[u-8,15],[u-8,8,u+8,8,u+8,15],[u+8,23,u-8,23,u-8,15]);
        panel(metal,[u-4,15],[u-4,11,u+4,11,u+4,15],[u+4,19,u-4,19,u-4,15]);
        line(bright,1.3,[u-6,11],[u-2,9,u+3,10]);line("#465460",1,[u-1,15],[u+1,15]);
       }
       panel(gold,[48,8],[54,8],[58,19],[52,20],[48,8]);
      }
     }else{
      panel(cuff,[-25,-40],[0,-35,25,-40],[23,-8,29,-6,28,5],[22,10,-22,10,-28,5],[-29,-8,-23,-10,-25,-40]);
      line(outline,3,[-24,-40],[0,-35,24,-40]);line(glossy,1.5,[-23,-41],[0,-37,23,-41]);
      if(back){
       panel(gold,[-5,-38],[5,-38],[6,2],[-6,2]);panel(trim,[-26,4],[-25,-8,25,-8,26,4],[22,8,-22,8,-26,4]);
       stitch([-23,2],[0,-7,23,2]);
      }else{
       panel(gold,[-12,-34],[12,-34],[15,0],[-15,0]);
       for(let j=0;j<4;j++)lace(-10-j,-30+j*7,10+j,-30+j*7);
       panel(upper,[-27,4],[-25,-10,25,-10,27,4],[23,8,-23,8,-27,4]);
       line(glossy,1.4,[-22,2],[0,-6,22,2]);
      }
      panel(base,[-28,3],[0,8,28,3],[28,10,23,12,0,12],[-23,12,-28,10,-28,3]);
      if(type==="ice"){
       panel(metal,[-4,10],[4,10],[4,21],[0,22],[-4,21]);line("#e9f4f4",1.2,[-1,11],[-1,22]);
      }else{
       panel(metal,[-22,10],[22,10],[22,14],[-22,14]);
       for(const u of [-16,16]){panel(dark,[u-8,15],[u-8,7,u+8,7,u+8,15],[u+8,22,u-8,22,u-8,15]);panel(edge,[u-6,15],[u-6,9,u+6,9,u+6,15],[u+6,23,u-6,23,u-6,15]);line(bright,1.2,[u-3,11],[u+3,11])}
      }
     }
     return;
    }
    // Waterproof Wellington: its shaft is painted in shin coordinates
    // above, and the continuous lower rubber shell follows the foot.
    if(side){
     panel(upper,[-27,12],[-31,-2,-26,-15,-24,-27],[-9,-23,12,-22,24,-25],[28,-20,29,-10,36,-9],[47,-13,58,-10,60,0],[62,8,56,14,51,16],[18,20,-17,18,-27,12]);
     line(glossy,2,[-21,-19],[-21,-4,-16,3]);line(glossy,1.8,[34,-5],[45,-11,53,-4]);line(outline,1.2,[-26,6],[-16,11,0,12]);
     panel(dark,[-28,11],[-10,15,28,13,43,11],[56,7,60,6,61,13],[59,20,50,23,38,23],[-16,23,-29,22,-30,18],[-28,11]);
     panel(edge,[-28,11],[-5,14,28,13,43,11],[56,7,60,7,60,12],[57,17,49,20,39,20],[-17,20,-29,19,-28,11]);
     line(bright,1.3,[-25,14],[9,17,39,15],[56,11]);for(let u=-22;u<50;u+=10)line(dark,1.9,[u,19],[u+2,22]);
    }else{
     panel(upper,[-26,-26],[0,-22,26,-26],[23,-7,30,-6,29,12],[24,21,-24,21,-29,12],[-30,-6,-23,-7,-26,-26]);
     if(back){line(outline,2,[0,-25],[0,9]);panel(trim,[-28,11],[-24,2,24,2,28,11],[22,17,-22,17,-28,11])}
     else{line(glossy,2,[-18,6],[-14,-8,3,-9]);line(outline,1.4,[-24,10],[0,3,24,10])}
     panel(dark,[-29,11],[0,16,29,11],[29,20,23,23,0,23],[-23,23,-29,20,-29,11]);line(bright,4,[-26,13],[0,19,26,13]);
    }
    return;
   }
   if(!side){
    panel(upper,[-27,-30],[-2,-25,27,-30],[23,-7,31,-6,30,12],[23,21,-24,21,-30,12],[-31,-7,-24,-8,-27,-30]);
    line(trim,5,[-26,-30],[0,-25,26,-30]);
    if(back){
     panel(gold,[-5,-31],[5,-31],[5,6],[-5,6]);
     panel(trim,[-29,11],[-29,-7,29,-7,29,11],[28,15],[-28,15]);
     stitch([-26,7],[0,-5,26,7]);
    }else{
     for(let j=0;j<3;j++)lace(-11-j,-24+j*7,11+j,-24+j*7);
     panel(cream,[-30,12],[-30,-9,30,-9,30,12],[26,18,-26,18,-30,12]);
    }
    panel("#66351e",[-30,11],[0,16,30,11],[30,20,25,22,0,22],[-25,22,-30,20,-30,11]);
    line(cream,6,[-28,12],[0,18,28,12]);return;
   }
   panel(upper,[-28,12],[-30,1,-28,-7,-26,-19],[-26,-35],[-13,-31,10,-29,21,-35],[26,-34,25,-24,32,-17],[38,-10,52,-14,56,-4],[60,1,58,11,55,14],[23,18,-19,16,-28,12]);
   line(trim,6,[-24,-34],[-9,-28,9,-29,20,-34]);
   line(upperInk("#529da0"),1.3,[-24,-35],[-8,-30,9,-30,20,-35]);
   panel(trim,[-28,11],[-30,-4,-23,-10,-24,-18],[-13,-17,-8,-6,-4,12]);
   stitch([-24,-15],[-15,-14,-10,-4,-7,10]);
   panel(gold,[-13,-11],[-7,-9,1,-4],[17,-17],[23,-11],[4,2,-1,5],[-10,1]);
   panel(trim,[10,-26],[16,-36,23,-36,25,-30],[29,-19,36,-13,42,-10],[33,0,31,8,31,13],[25,12],[27,-5,8,-17,10,-26]);
   stitch([12,-25],[13,-14,27,-7,27,9]);
   for(let j=0;j<3;j++){
    const u=17+4*j,v=-25+6*j;
    line(detailInk("#cb8941"),5,[u,v],[u+.25,v]);
    lace(u,v,u+9,v-2);
   }
   panel(cream,[35,11],[36,-3,41,-10,47,-10],[56,-10,60,0,58,9],[51,15,37,14,35,11]);
   line("#fff9e6",1.2,[39,1],[44,-11,53,-6]);
   panel("#66331e",[-29,9],[-8,10,25,10,30,10],[44,10,58,4],[61,12,56,19,49,21],[42,22,30,22],[-4,22],[-28,23,-30,21,-29,9]);
   panel(cream,[-29,8],[-15,11,16,9,30,9],[45,9,58,4],[60,9,57,14,51,16],[42,18,30,18],[-9,18],[-30,19,-30,17,-29,8]);
   line("#fffbe3",1.2,[-27,10],[7,12,30,11],[48,11,56,7]);
   line("#90552a",1.3,[-27,16],[1,17,30,16],[46,16,56,12]);
   for(let i=-23;i<50;i+=6)line("#ac6733",1.2,[i,19],[i+1,21]);
  });
  ctx.restore();
 }
 // One continuous denim panel per side. All subpaths wind clockwise.
 const denimInk=hex=>wardrobeTint(fitted.pants,0,hex),denimAccent=hex=>wardrobeTint(fitted.pants,1,hex);
 function profileJeans(leg,near){
  const [hip,knee,ankle]=leg;
  const tilt=angle(spine[1],spine[2])*(["walk","jump","leap"].includes(view) ? .65 : 1);
  const thigh=angle(hip,knee),shin=angle(knee,ankle),h=length(knee,ankle);
  const boots=closedShoeWorn();
  const {lift,hemAngle,cuff}=denimHem(leg,boots);
  function contour(x,y,a,draw){
   const cs=Math.cos(a),sn=Math.sin(a);
   const p=(u,v)=>[x+cs*u-sn*v,y+sn*u+cs*v];
   draw({
    moveTo:(u,v)=>ctx.moveTo(...p(u,v)),lineTo:(u,v)=>ctx.lineTo(...p(u,v)),
    quadraticCurveTo:(a,b,c,d)=>ctx.quadraticCurveTo(...p(a,b),...p(c,d)),
    bezierCurveTo:(a,b,c,d,e,f)=>ctx.bezierCurveTo(...p(a,b),...p(c,d),...p(e,f)),
    closePath:()=>ctx.closePath()
   });
  }
  ctx.save();ctx.beginPath();
  contour(...hip,thigh,ctx=>{
   const l=length(hip,knee);
   ctx.moveTo(-36,0);ctx.bezierCurveTo(-36,-44,36,-44,36,0);
   ctx.lineTo(29,l);ctx.bezierCurveTo(29,l+37,-29,l+37,-29,l);ctx.closePath();
  });
  contour(...knee,shin,ctx=>{
   ctx.moveTo(-29,0);ctx.bezierCurveTo(-29,-37,29,-37,29,0);
  });
  const calf=(x,y)=>[knee[0]+Math.cos(shin)*x-Math.sin(shin)*y,knee[1]+Math.sin(shin)*x+Math.cos(shin)*y];
  if(boots){
   ctx.bezierCurveTo(...calf(29,h*.31),...cuff(29,-16),...cuff(25));
   ctx.quadraticCurveTo(...cuff(-1,8),...cuff(-27));
   ctx.bezierCurveTo(...cuff(-30,-16),...calf(-29,h*.31),...calf(-29,0));
  }else{
   ctx.lineTo(...calf(29,h));ctx.quadraticCurveTo(...calf(0,h+8),...calf(-29,h));
  }
  ctx.closePath();
  if(near)contour(px,py,tilt,ctx=>{
   ctx.moveTo(-45,-31);ctx.quadraticCurveTo(0,-39,50,-31);
   ctx.bezierCurveTo(59,-15,59,12,48,29);
   ctx.bezierCurveTo(24,56,-17,53,-35,32);
   ctx.bezierCurveTo(-51,15,-51,-13,-45,-31);ctx.closePath();
   // Tangent gussets bridge the seat to the moving upper thigh.
   const x=(knee[0]-px)*Math.cos(tilt)+(knee[1]-py)*Math.sin(tilt);
   const y=(knee[1]-py)*Math.cos(tilt)-(knee[0]-px)*Math.sin(tilt);
   const a=Math.atan2(x,y);
   for(const d of [-1,1]){
    const ex=x*.78+d*30*Math.cos(a),ey=y*.78-d*30*Math.sin(a);
    if(ey<23)continue;
    ctx.moveTo(0,0);
    if(d===1){
     ctx.lineTo(54,-5);ctx.bezierCurveTo(54,22,ex-x*.23,ey-y*.23,ex,ey);
    }else{
     ctx.lineTo(ex,ey);ctx.bezierCurveTo(ex-x*.23,ey-y*.23,-48,22,-48,-5);
    }
    ctx.closePath();
   }
  });
  ctx.clip();
  // Both panels share the same weave at the hip. Separate them below the crotch.
  local(px,py,tilt,()=>{
   ctx.fillStyle=denimInk("#365275");ctx.fillRect(-240,-240,480,480);
   ctx.drawImage(denimSheet(),-240,-240,480,480);
   const shade=ctx.createLinearGradient(-55,0,58,0);
   shade.addColorStop(0,denimInk("#10263d50"));shade.addColorStop(.47,denimInk("#abc9ef16"));shade.addColorStop(1,denimInk("#122a4844"));
   ctx.fillStyle=shade;ctx.fillRect(-240,-240,480,480);
  });
  // Bind the cloth to each segment, leaving the belt and pocket on the hips.
  local(...hip,thigh,()=>ctx.drawImage(denimCut(near,false),-48,0,96,length(hip,knee)*136/80));
  local(...knee,shin,()=>ctx.drawImage(denimCut(near,true),-48,-32*h/80,96,136*h/80));
  const bend=Math.atan2(Math.sin(shin-thigh),Math.cos(shin-thigh));
  const flex=Math.min(1,Math.abs(bend)/1.45);
  // A continuous side seam follows the knee bisector through the bend.
  const edge=near?-16:16;
  const offset=(point,a,d,s)=>[point[0]+Math.cos(a)*d-Math.sin(a)*s,point[1]+Math.sin(a)*d+Math.cos(a)*s];
  const mid=offset(knee,thigh+bend*.5,edge,0);
  const end=boots?cuff(edge*.87,-3):offset(ankle,shin,edge*.87,-16);
  const top=offset(hip,thigh,edge,26);
  const ink=ctx.createLinearGradient(...top,...knee);
  ink.addColorStop(0,denimInk("#10294200"));ink.addColorStop(.52,denimInk("#10294290"));ink.addColorStop(1,denimInk("#10294290"));
  ctx.save();ctx.beginPath();ctx.moveTo(...top);
  ctx.quadraticCurveTo(...offset(knee,thigh,edge,-17),...mid);
  ctx.quadraticCurveTo(...offset(knee,shin,edge,17),...end);
  ctx.lineWidth=3.1;ctx.strokeStyle=ink;ctx.stroke();
  const thread=ctx.createLinearGradient(...top,...knee);
  thread.addColorStop(0,denimAccent("#efcc8d00"));thread.addColorStop(.56,denimAccent("#efcc8d9c"));thread.addColorStop(1,denimAccent("#efcc8d9c"));
  ctx.setLineDash([3.5,2.4]);ctx.lineWidth=1;ctx.strokeStyle=thread;ctx.stroke();ctx.restore();
  function crease(x,y,w,bow,depth,opacity){
   ctx.save();ctx.translate(x,y);
   const ridge=ctx.createLinearGradient(0,-depth,0,depth);
   ridge.addColorStop(0,denimInk("#09244100"));ridge.addColorStop(.42,denimInk("#122847bc"));
   ridge.addColorStop(.59,denimInk("#b6d6ee91"));ridge.addColorStop(1,denimInk("#d4ebff00"));
   ctx.globalAlpha*=opacity;ctx.fillStyle=ridge;ctx.beginPath();
   ctx.moveTo(0,-depth);ctx.quadraticCurveTo(w*.44,bow-depth,w,bow);
   ctx.quadraticCurveTo(w*.48,bow+depth,0,depth);ctx.closePath();ctx.fill();ctx.restore();
  }
  local(...knee,thigh+bend*.5,()=>{
   if(bend<0)ctx.scale(-1,1);
   const reach=16+23*flex;
   crease(-26,-6-flex*4,reach,3,3+3*flex,.24+.63*flex);
   crease(-26,5,reach*.83,-2,3+flex,.2+.55*flex);
   crease(26,12,-21,-3,4,.14+.24*flex);
  });
  local(...knee,shin,()=>{
   const hem=h-(boots?lift+9:27);
   crease(-21,hem,31,-3,4,.56);
   crease(21,hem-8,-24,2,3,.4);
  });
  if(!near)local(...hip,thigh,()=>{
   const shadow=ctx.createLinearGradient(0,22,0,92);
   shadow.addColorStop(0,denimInk("#0a244600"));shadow.addColorStop(1,denimInk("#0a244668"));
   ctx.fillStyle=shadow;ctx.fillRect(-240,-240,480,480);
  });
  if(near)local(px,py,tilt,()=>ctx.drawImage(denimTrim,-50,-36,108,84));
  if(boots)local(...cuff(0,lift),hemAngle,()=>{
   const y=-lift;
   ctx.beginPath();ctx.moveTo(-28,y-2);ctx.quadraticCurveTo(0,y+6,26,y-2);
   ctx.strokeStyle=denimInk("#162a41a6");ctx.lineWidth=3;ctx.stroke();
   ctx.beginPath();ctx.moveTo(-28,y-5);ctx.quadraticCurveTo(0,y+3,26,y-5);
   ctx.strokeStyle=denimAccent("#f1ca8799");ctx.setLineDash([3,2]);ctx.lineWidth=1;ctx.stroke();
  });
  if(!boots)local(...knee,shin,()=>patch(fitted.pants,near?316:217,355,70,26,-32,h-21,64,23));
  ctx.restore();
 }

 // Each new garment has six independent direction-specific paintings.
 // Stretch only along the original two leg bones. A strip mesh preserves
 // the painted folds, stitching and ankle cuff through every flexion.
 function paintedSeatTilt(){return side?angle(spine[1],spine[2])*(["walk","jump","leap"].includes(view)?.65:1):angle(spine[0],spine[2])*.38}
 function paintedLeg(leg,d){
  const item=fitted.pants,img=textureFor(item);
  if(!img)return;
  const [hip,knee,ankle]=leg,dir=back?"back":side?"side":"front",far=side&&d<0;
  const boots=closedShoeWorn(),upper=angle(hip,knee),lower=angle(knee,ankle);
  const delta=Math.atan2(Math.sin(lower-upper),Math.cos(lower-upper));
  const hem=denimHem(leg,boots);
  const endpoint=boots?hem.cuff(0):[ankle[0]+Math.sin(lower)*2,ankle[1]-Math.cos(lower)*2];
  const extend=side?0:19;
  const start=[hip[0]+Math.sin(upper)*extend,hip[1]-Math.cos(upper)*extend];
  const mid=knee,half=side?Math.max(35,item.hipRadius):climbing?Math.max(33,item.hipRadius):item.hipRadius;
  const kr=climbing?Math.max(27,item.kneeRadius):item.kneeRadius,cr=climbing?Math.max(25,item.calfRadius):item.calfRadius,wr=item.cuffRadius;
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  const mixPoint=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  // Let the knee bend live under the painted fold of the single leg.
  // Cuff is anchored to the ORIGINAL shoe pose, not to an arbitrary y.
  const at=t=>{
   const point=t<=.5?mixPoint(start,mid,t*2):mixPoint(mid,endpoint,(t-.5)*2);
   const rot=upper+delta*smooth((t-.38)/.24)+(boots?Math.atan2(Math.sin(hem.hemAngle-lower),Math.cos(hem.hemAngle-lower))*smooth((t-.82)/.18):0);
   let radius=t<=.5?mix(half,kr,smooth(t*2)):t<=.81?mix(kr,cr,smooth((t-.5)/.31)):mix(cr,wr,smooth((t-.81)/.19));
   // In profile the hip is deeper than the face-on projection; the far
   // leg is slightly shaded, but its original width is never reduced.
   if(side)radius+=2*(1-smooth((t-.45)/.55));
   return {point,rot,radius,t};
  };
  const rows=item.panels.rows[dir],sections=Array.from({length:rows.length+1},(_,i)=>at(i/rows.length));
  // Tuck the upper seam underneath the visible waist in pelvis-local
  // coordinates. Only the proximal thigh is affected, never the bent knee
  // or lower leg. In high poses the leg can still project outside the hip.
  const waistTilt=paintedSeatTilt(),waistCos=Math.cos(waistTilt),waistSin=Math.sin(waistTilt);
  const waistHalf=side?item.seatSide:item.seatFront;
  const edge=(q,sign)=>{
   const x=q.point[0]+sign*q.radius*Math.cos(q.rot),y=q.point[1]+sign*q.radius*Math.sin(q.rot);
   const lx=(x-px)*waistCos+(y-py)*waistSin,ly=-(x-px)*waistSin+(y-py)*waistCos;
   const upright=side?1:1-smooth((Math.abs(waistTilt)-.35)/.35);
   const strength=upright*(1-smooth((q.t-(side?.015:.065))/(side?.065:.10)))*(1-smooth((Math.abs(lx)-waistHalf-(side?2:4))/(side?18:24)));
   // Hide only the upper thigh edge lying within the torso's waist.
   // A lifted knee outside that area must retain its full silhouette.
   const coreY=-(q.point[0]-px)*waistSin+(q.point[1]-py)*waistCos;
   const waistTuck=side?Math.min(Math.max(0,coreY-14-ly),
     (1-smooth((Math.abs(lx)-waistHalf+12)/16))*(1-smooth((q.t-.31)/.13))*Math.max(0,-17-ly)):0;
   const tuck=Math.max(Math.max(0,-5-ly)*strength,waistTuck);
   return [x-waistSin*tuck,y+waistCos*tuck];
  };
  ctx.save();ctx.beginPath();
  for(let i=0;i<rows.length;i++){
   const a=sections[i],b=sections[i+1];
   ctx.moveTo(...edge(a,-1));ctx.lineTo(...edge(a,1));ctx.lineTo(...edge(b,1));ctx.lineTo(...edge(b,-1));ctx.closePath();
  }
  ctx.moveTo(mid[0]+kr,mid[1]);ctx.arc(...mid,kr,0,Math.PI*2);ctx.closePath();
  ctx.clip();
  const minX=Math.min(start[0],mid[0],endpoint[0])-half-8,minY=Math.min(start[1],mid[1],endpoint[1])-half-8;
  const maxX=Math.max(start[0],mid[0],endpoint[0])+half+8,maxY=Math.max(start[1],mid[1],endpoint[1])+half+8;
  // Same actual textile, underneath the tiny intersections of warped
  // strips. No skin replacement or opaque rectangular repair region.
  ctx.drawImage(img,...item.panels.materials[dir],minX,minY,maxX-minX,maxY-minY);
  for(let i=0;i<rows.length;i++){
   const a=sections[i],b=sections[i+1],m=at((i+.5)/rows.length);
   const dx=b.point[0]-a.point[0],dy=b.point[1]-a.point[1],dist=Math.hypot(dx,dy);
   if(dist<.05)continue;
   const cos=Math.cos(m.rot),sin=Math.sin(m.rot);
   // One small native texture strip mapped to the average cross section.
   // Short overlaps close antialias seams at the flexed knee.
   ctx.save();ctx.transform(cos,sin,dx/dist,dy/dist,m.point[0],m.point[1]);
   if(!side&&d<0)ctx.scale(-1,1);
   ctx.drawImage(img,...rows[i],-m.radius-1,-dist*.5-.85,2*m.radius+2,dist+1.7);
   ctx.restore();
  }
  if(far){ctx.fillStyle="#13222d2d";ctx.fillRect(minX,minY,maxX-minX,maxY-minY)}
  ctx.restore();
 }
 // The approved denim profile connects the seat tangentially to the
 // articulated thigh. Do the same for the new painted garments rather
 // than drawing a fixed shorts-shaped seat over two moving tubes.
 function paintedProfile(leg,d){
  if(d<0){paintedLeg(leg,d);return}
  const item=fitted.pants,img=textureFor(item);if(!img)return;
  const [hip,knee]=leg,tilt=paintedSeatTilt(),cs=Math.cos(tilt),sn=Math.sin(tilt);
  const localPt=p=>[(p[0]-px)*cs+(p[1]-py)*sn,-(p[0]-px)*sn+(p[1]-py)*cs];
  const [hx,hy]=localPt(hip),[kx,ky]=localPt(knee);
  const vx=kx-hx,vy=ky-hy,len=Math.hypot(vx,vy)||1,ux=vx/len,uy=vy/len;
  const width=item.atlas==="bottom-loose-v49"?1.07:1;
  const L=-48*width,R=51*width;
  function bridge(g){
   g.beginPath();
   // The approved denim hip contour and tangent gussets form a single
   // silhouette. Keep its depth at the hip and merge it into the thigh,
   // with the width of the individual garment.
   g.moveTo(L,-29);g.quadraticCurveTo(0,-36,R,-29);
   g.bezierCurveTo(R+7,-15,R+7,12,R-2,29);
   g.bezierCurveTo(24*width,56,-17*width,53,L+10,32);
   g.bezierCurveTo(L-6,15,L-6,-13,L,-29);g.closePath();
   // Gussets meet the actual mesh cross section inside its edge, so
   // neither a thin-leg cut nor a bent thigh leaves a dangling wedge.
   const t=.69,s=t*t*(3-2*t);
   const rad=Math.max(35,item.hipRadius)*(1-s)+item.kneeRadius*s;
   const jx=hx+vx*t,jy=hy+vy*t;
   for(const d of [-1,1]){
    const ex=jx+d*rad*uy,ey=jy-d*rad*ux;
    if(ey<23)continue;
    const inset=Math.min(25,len*.31);
    g.moveTo(hx,hy);
    if(d===1){
     g.lineTo(R+2,-5);g.bezierCurveTo(R+1,19,ex-ux*inset,ey-uy*inset,ex,ey);
    }else{
     g.lineTo(ex,ey);g.bezierCurveTo(ex-ux*inset,ey-uy*inset,L-1,19,L-2,-5);
    }
    g.closePath();
   }
  }
  local(px,py,tilt,()=>{
   ctx.save();bridge(ctx);ctx.clip();
   ctx.beginPath();ctx.rect(-250,-12,500,450);ctx.clip();
   ctx.drawImage(img,...item.panels.materials.side,-135,-30,270,240);
   ctx.restore();
  });
  paintedLeg(leg,d);
  const rect=item.panels.seats.side,height=25+item.seatDrop;
  const painted=bottomSeatFrame(img,"side",rect,item.atlas);
  const waist=bottomWaistEdges[item.atlas].side;
  const w0=waist[0][0]-rect[0],w1=waist.at(-1)[0]-rect[0],wc=(w0+w1)/2;
  const bodyWidth=R-L,baseScale=bodyWidth/(w1-w0);
  local(px,py,tilt,()=>{
   ctx.save();bridge(ctx);ctx.clip();
   const n=28;
   for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,q=(a+b)*.5;
    const blend=Math.max(0,Math.min(1,(q-.28)/.72));
    const k=blend*blend*(3-2*blend);
    const scale=baseScale*(1-k)+bodyWidth/rect[2]*k;
    const center=(L+R)/2*(1-k)+(hx+vx*.31)*k;
    const sourceCenter=wc*(1-k)+rect[2]*.5*k;
    const y=-25+a*height,dy=(b-a)*height;
    ctx.drawImage(painted,0,a*rect[3],rect[2],(b-a)*rect[3],center-sourceCenter*scale,y,rect[2]*scale,dy+.25);
   }
   ctx.restore();
  });
 }
 function paintedSeat(){
  const item=fitted.pants,img=textureFor(item);if(!img)return;
  const dir=back?"back":side?"side":"front";
  const tilt=paintedSeatTilt();
  const half=side?item.seatSide:item.seatFront+(climbing?2:0);
  const rect=item.panels.seats[dir],height=25+item.seatDrop;
  // A true crotch gusset of the same original fabric joins the two legs
  // under the pelvic painting. It covers the lower belly only where the
  // garment actually runs between the thighs.
  local(px,py,tilt,()=>{
   const wide=side?half*.78:half*.72;
   ctx.save();ctx.beginPath();
   if(side){
    ctx.moveTo(-wide,-8);ctx.quadraticCurveTo(-wide,19,-wide*.72,33);
    ctx.quadraticCurveTo(0,51,wide*.76,32);
    ctx.quadraticCurveTo(wide,13,wide,-8);
   }else{
    ctx.moveTo(-wide,-8);ctx.lineTo(wide,-8);
    ctx.bezierCurveTo(wide,13,wide*.9,29,wide*.56,39);
    ctx.quadraticCurveTo(wide*.32,51,9,53);
    ctx.quadraticCurveTo(0,54,-9,53);
    ctx.quadraticCurveTo(-wide*.32,51,-wide*.56,39);
    ctx.bezierCurveTo(-wide*.9,29,-wide,13,-wide,-8);
   }
   ctx.closePath();ctx.clip();
   ctx.drawImage(img,...item.panels.materials[dir],-wide,-14,wide*2,72);
   ctx.restore();
   // Only the bottom overlap fades into the continuous thigh art; the
   // real waistband, pockets, drawstrings and side seam remain untouched.
   const painted=bottomSeatFrame(img,dir,rect,item.atlas);
   ctx.drawImage(painted,-half,-25,2*half,height);
  });
 }
 function jeans(leg,d){
  if(side)return profileJeans(leg,d>0);
  const k=back||side?200:0;
  for(let n=0;n<2;n++){
   const a=leg[n],b=leg[n+1],len=length(a,b);
   local(...a,angle(a,b),()=>{
    ctx.beginPath();
    if(n===1&&closedShoeWorn()){
     ctx.moveTo(-29,9);ctx.quadraticCurveTo(-29,-17,0,-18);ctx.quadraticCurveTo(29,-17,29,9);
     ctx.quadraticCurveTo(23,len*.46,20,len-24);ctx.lineTo(-20,len-24);
     ctx.quadraticCurveTo(-23,len*.46,-29,9);ctx.closePath();
    }else ctx.roundRect(-29,-20,58,len+(n?24:42),21);
    ctx.clip();ctx.fillStyle=denimInk("#365275");ctx.fillRect(-35,-31,70,len+58);
    const sx=k+(d<0?42:112);
    patch(fitted.pants,sx,n?306:263,48,n?49:55,-30,-20,60,len+40);
    if(n===1&&!closedShoeWorn())patch(fitted.pants,k+(d<0?17:116),355,70,26,-32,len-21,64,22);
   });
  }
 }
 const tee=fitted.shirt;
 const trunk=angle(spine[0],spine[2]);
 let necklaceEdge=bareChestEdge;
 const raised=path=>(1-Math.cos(angle(path[0],path[1])-trunk))*.5;
 function fabric(item,sx,sy,w,h,x,y,dw,dh){
  const img=textureFor(item);if(!img)return;const q=img.width/1254;
  ctx.drawImage(img,sx*q,sy*q,w*q,h*q,x,y,dw,dh);
 }
 function clothShade(w,h,dark,item=null){
  const g=ctx.createLinearGradient(-w,0,w,0);
  const tint=hex=>item?wardrobeTint(item,0,hex):hex;
  g.addColorStop(0,tint("#30180761"));g.addColorStop(.42,tint("#fff4c011"));g.addColorStop(1,tint("#30180770"));
  ctx.fillStyle=g;ctx.fillRect(-w,-40,2*w,h+90);
  if(dark){ctx.fillStyle=tint("#11203133");ctx.fillRect(-w,-40,2*w,h+90)}
 }
 // Shared artwork-driven long sleeve. Every pose uses the existing shoulder,
 // elbow and hand points; a continuous clipped textile shape spans the joint.
 // Native source artwork provides the weave, cuff, and all decorative details.
 function paintedSleeve(path){
  const img=textureFor(tee);if(!img)return;
  const [a,b,c]=path,upper=length(a,b),lower=length(b,c);
  if(upper<1||lower<1)return;
  const r=tee.upperRadius,e=tee.elbowRadius,w=tee.wristRadius;
  const end=Math.max(9,lower-20), cuff=Math.min(tee.cuffLen,end*.55);
  const alpha=angle(a,b),beta=angle(b,c),turn=Math.atan2(Math.sin(beta-alpha),Math.cos(beta-alpha));
  const [sx,sy,sw,sh]=tee.panels.sleeve,material=tee.panels.material,cuffArt=tee.panels.cuff;
  const x=Math.min(a[0],b[0],c[0])-r-5,y=Math.min(a[1],b[1],c[1])-r-5;
  const dw=Math.max(a[0],b[0],c[0])+r+5-x,dh=Math.max(a[1],b[1],c[1])+r+5-y;
  function tube(start,t,len,from,to,round){
   const dx=Math.cos(t),dy=Math.sin(t),ex=start[0]-dy*len,ey=start[1]+dx*len;
   ctx.moveTo(start[0]-dx*from,start[1]-dy*from);
   ctx.arc(...start,from,t-Math.PI,t);
   ctx.lineTo(ex+dx*to,ey+dy*to);
   if(round)ctx.arc(ex,ey,to,t,t+Math.PI);
   else ctx.quadraticCurveTo(ex-3*dy,ey+3*dx,ex-dx*to,ey-dy*to);
   ctx.closePath();
  }
  ctx.save();ctx.beginPath();
  tube(a,alpha,upper,r,e,true);
  tube(b,beta,end,e,w,false);
  ctx.clip();
  // One uninterrupted underlying paint prevents a transparent elbow gap
  // even in a deeply folded pose. The two textured pieces follow the bones.
  ctx.drawImage(img,...material,x,y,dw,dh);
  local(...a,alpha,()=>{
   ctx.drawImage(img,sx,sy,sw,Math.round(sh*.72),-r-3,-r-3,2*r+6,upper+e+r+6);
  });
  local(...b,beta,()=>{
   ctx.drawImage(img,sx,sy+Math.round(sh*.24),sw,Math.round(sh*.58),-e-2,-e,2*e+4,end+e);
  });
  // Soft fold at the elbow follows the bend, not an extra painted patch of skin.
  if(Math.abs(turn)>.3)local(...b,alpha+turn*.5,()=>{
   const crease=ctx.createLinearGradient(0,-7,0,9);
   crease.addColorStop(0,"#00000000");crease.addColorStop(.48,"#251e1962");crease.addColorStop(1,"#00000000");
   ctx.fillStyle=crease;ctx.globalAlpha*=Math.min(.6,Math.abs(turn)*.30);
   ctx.fillRect(-e,-7,2*e,16);
  });
  // Exactly one painted cuff, ending before the original hand center.
  local(...b,beta,()=>{
   ctx.drawImage(img,...cuffArt,-w-1,end-cuff-2,2*w+2,cuff+5);
  });
  if(side&&path===farArm){ctx.fillStyle="#18212625";ctx.fillRect(x,y,dw,dh)}
  ctx.restore();
 }
 function longSleeve(path){
  const [a,b,c]=path, h=Math.max(12,length(b,c)-14);
  const x=Math.min(a[0],b[0],c[0])-30,y=Math.min(a[1],b[1],c[1])-30;
  const w=Math.max(a[0],b[0],c[0])+30-x,d=Math.max(a[1],b[1],c[1])+30-y;
  // Clip one continuous textile across both bones, even at a folded elbow.
  ctx.save();ctx.beginPath();
  function tube(start,end,r,len,rounded){
   const t=angle(start,end),dx=Math.cos(t),dy=Math.sin(t);
   const ex=start[0]-dy*len,ey=start[1]+dx*len;
   ctx.moveTo(start[0]-dx*r,start[1]-dy*r);
   ctx.arc(...start,r,t-Math.PI,t);
   ctx.lineTo(ex+dx*r,ey+dy*r);
   if(rounded)ctx.arc(ex,ey,r,t,t+Math.PI);
   else ctx.quadraticCurveTo(ex-6*dy,ey+6*dx,ex-dx*r,ey-dy*r);
   ctx.closePath();
  }
  tube(a,b,26,length(a,b),true);
  tube(b,c,23,h-11,false);
  ctx.clip();
  fabric(tee,36,874,320,310,x,y,w,d);

  local(x+w/2,y,0,()=>clothShade(w/2,d,side&&path===farArm,tee));
  ctx.restore();
  local(...b,angle(b,c),()=>{
   ctx.beginPath();ctx.roundRect(-22,h-14,44,16,5);ctx.clip();
   fabric(tee,957,748,138,39,-22,h-14,44,16);clothShade(22,h,side&&path===farArm,tee);
  });
 }
 function relaxedSleeve(sign){
  local(tx,ty,trunk,()=>{
   ctx.scale(sign,1);
   ctx.beginPath();ctx.moveTo(47,-11);
   ctx.bezierCurveTo(68,-10,74,16,86,48);
   ctx.bezierCurveTo(93,61,92,89,89,98);
   ctx.quadraticCurveTo(70,103,48,97);
   ctx.bezierCurveTo(43,74,54,60,48,39);
   ctx.quadraticCurveTo(42,12,47,-11);ctx.clip();
   fabric(tee,84,876,190,307,36,-13,60,115);
   const g=ctx.createLinearGradient(43,0,92,0);
   g.addColorStop(0,wardrobeTint(tee,0,"#7133008c"));g.addColorStop(.58,wardrobeTint(tee,0,"#ffab250f"));g.addColorStop(1,wardrobeTint(tee,0,"#86340055"));
   ctx.fillStyle=g;ctx.fillRect(36,-13,60,115);
  });
  local(tx+sign*68,ty+96,-sign*.05,()=>{
   ctx.beginPath();ctx.roundRect(-21,-5,42,15,4);ctx.clip();
   fabric(tee,957,748,138,39,-21,-5,42,15);clothShade(21,15,false,tee);
  });
 }
 // The approved sun sweatshirt is the front-view fit reference.  Unlike
 // the animated side/rear bone tubes, the relaxed frontal sleeve starts at
 // the actual shoulder seam and descends in a single tapered curve.
 function frontSleeveContour(short){
  ctx.beginPath();ctx.moveTo(47,-11);
  if(short){
   ctx.bezierCurveTo(68,-10,74,16,83,39);
   ctx.quadraticCurveTo(64,49,49,44);
   ctx.bezierCurveTo(49,33,45,11,47,-11);
  }else{
   ctx.bezierCurveTo(68,-10,74,16,86,48);
   ctx.bezierCurveTo(93,61,92,89,89,98);
   ctx.quadraticCurveTo(70,103,48,97);
   ctx.bezierCurveTo(43,74,54,60,48,39);
   ctx.quadraticCurveTo(42,12,47,-11);
  }
  ctx.closePath();ctx.clip();
 }
 function frontPaintedSleeve(sign){
  const img=textureFor(tee);if(!img)return;
  local(tx,ty,trunk,()=>{
   ctx.scale(sign,1);frontSleeveContour(false);
   const [sx,sy,sw,sh]=tee.panels.sleeve;
   // Native painted sleeve, with the cuff removed from this sample. Its
   // own material fills the silhouette; no second rounded shoulder cap.
   ctx.drawImage(img,...tee.panels.material,36,-13,60,115);
   const upperH=tee.panels.cuff[1]-sy;
   ctx.drawImage(img,sx+sw*.12,sy+sh*.06,sw*.76,upperH-sh*.06,42,-12,51,113);
   const g=ctx.createLinearGradient(46,0,92,0);
   g.addColorStop(0,"#17120e55");g.addColorStop(.4,"#00000000");g.addColorStop(1,"#17120e22");
   ctx.fillStyle=g;ctx.fillRect(36,-13,60,115);
  });
  local(tx+sign*68,ty+96,-sign*.05,()=>{
   ctx.beginPath();ctx.roundRect(-21,-5,42,15,4);ctx.clip();
   ctx.drawImage(img,...tee.panels.cuff,-21,-5,42,15);
  });
 }
 function frontShortSleeve(sign){
  // Use the actual frontal shirt painting with its original stripes and
  // seam, aligned with the body instead of the rotated profile swatch.
  local(tx,ty,trunk,()=>{
   ctx.scale(sign,1);frontSleeveContour(true);
   // A narrow source swatch fills the original garment's transparent edge
   // only inside the same shoulder contour.
   patch(tee,152,45,31,58,43,-13,47,63);
   if(sign<0)ctx.scale(-1,1);
   patch(tee,...tee.views.front,-91,-35,182,131+tee.drop);
   if(sign<0)ctx.scale(-1,1);
   const g=ctx.createLinearGradient(47,0,85,0);
   g.addColorStop(0,"#421a2031");g.addColorStop(.58,"#00000000");g.addColorStop(1,"#421a2019");
   ctx.fillStyle=g;ctx.fillRect(43,-13,47,63);
  });
 }
 function rearShortSleeve(sign){
  // Relaxed rear view has the same lateral shoulder positions as the
  // frontal body; a round sleeve around the upper-arm bone would overlap
  // the visible back. Paint the actual rear atlas in the same transform as
  // the torso, along the side contour, before the back covers the inner edge.
  local(tx,ty,0,()=>{
   ctx.scale(sign,1);frontSleeveContour(true);
   patch(tee,348,45,32,58,43,-13,47,63);
   if(sign<0)ctx.scale(-1,1);
   patch(tee,...tee.views.back,-104,-39,208,131+tee.drop);
   if(sign<0)ctx.scale(-1,1);
   const g=ctx.createLinearGradient(51,0,85,0);
   g.addColorStop(0,"#301b1a16");g.addColorStop(.60,"#00000000");g.addColorStop(1,"#301b1a22");
   ctx.fillStyle=g;ctx.fillRect(43,-13,47,63);
  });
 }
 function shorts(leg,d){
  const pants=fitted.pants,style=pants.shortsArt,extension=pants.frontExtension||0;
  function sample(name,fallback,x,y,w,h){
   const rect=style?.[name];
   if(!rect)return fabric(pants,...fallback,x,y,w,h);
   const img=textureFor(pants);if(!img)return;
   if(name==="front"&&style.frontMask){const panel=shortFrontPanel(img,style);if(panel){ctx.drawImage(panel,x,y,w,h);return}}
   ctx.drawImage(img,...rect,x,y,w,h);
  }
  if(view==="front"){
   if(d>0)local(px,py,0,()=>{
    ctx.beginPath();ctx.roundRect(-75,-28,150,97+extension,5);ctx.clip();
    if(!style?.frontMask)sample("under",[480,930,120,160],-10,28,20,23);
    sample("front",[838,880,412,331],-75,-37,150,99+extension);
   });
   return;
  }
  const [hip,k]=leg, r=angle(hip,k),far=side&&d<0;
  const h=Math.max(39,length(hip,k)*(pants.shortLength||.72)),w=far?32:35;
  ctx.save();
  if(far&&layer==="both"){
   // The distant cuff goes behind the exposed part of the near thigh.
   const [a,b]=nearLeg,len=length(a,b);
   ctx.beginPath();ctx.rect(-1000,-1000,2000,2000);
   local(...a,angle(a,b),()=>ctx.roundRect(-24,10,48,len+13,24));
   ctx.clip("evenodd");
  }
  // Join both thighs at the pelvis. The seat stays with the trunk in a squat.
  if(d>0)local(px,py,trunk,()=>{
   const half=side?47:60;
   ctx.beginPath();ctx.roundRect(-half,-34,2*half,79,[15,15,38,38]);ctx.clip();
   sample("material",[450,863,339,340],-half,-35,2*half,82);

   clothShade(half,76,false,fitted.pants);
  });
  ctx.beginPath();
  local(px,py,trunk,()=>ctx.rect(-200,-24,400,240));ctx.clip();
  local(...hip,r,()=>{
   ctx.beginPath();
   ctx.moveTo(-w,h-6);
   ctx.bezierCurveTo(-w,-5,-w-11,-38,0,-38);
   ctx.bezierCurveTo(w+11,-38,w,-5,w,h-6);
   ctx.quadraticCurveTo(w,h-1,w-5,h);
   ctx.quadraticCurveTo(0,h+6,5-w,h);
   ctx.quadraticCurveTo(-w,h-1,-w,h-6);ctx.closePath();ctx.clip();
   sample("material",[450,863,339,340],-w-8,-40,2*w+16,h+48);
   // Art fragments add a true pocket/side seam without changing the existing
   // articulated silhouette or painting over exposed skin.
   if(style&&d>0){
    const detail=back?"rearDetail":"sideDetail";
    if(style[detail])sample(detail,[],back?-20:-17,-5,back?40:34,Math.min(40,h*.65));
   }
   clothShade(w+6,h,far,fitted.pants);
   ctx.strokeStyle=wardrobeTint(pants,1,style?.seam||"#dabb83");ctx.lineWidth=.85;ctx.setLineDash([2,2]);ctx.beginPath();
   ctx.moveTo(d*13,1);ctx.lineTo(d*18,h-9);ctx.stroke();
   ctx.beginPath();ctx.moveTo(-w-2,h-12);ctx.quadraticCurveTo(0,h-6,w+2,h-12);
   ctx.lineTo(w+2,h+6);ctx.lineTo(-w-2,h+6);ctx.closePath();ctx.clip();
   if(style?.cuff){sample("cuff",[],-w-2,h-12,2*w+4,18);if(far){ctx.fillStyle="#14212630";ctx.fillRect(-w-2,h-13,2*w+4,20)}}
   else{ctx.fillStyle=wardrobeTint(pants,0,far?(style?.cuffDark||"#91b49b35"):(style?.cuffLight||"#a9c7ab55"));ctx.fillRect(-w-2,h-13,2*w+4,20)}
  });
  ctx.restore();
  if(d>0)local(px,py,trunk,()=>{
   const half=side?47:60;
   ctx.beginPath();ctx.roundRect(-half,-34,half*2,16,5);ctx.clip();
   sample(back&&style?.rearWaist?"rearWaist":"waist",[895,916,116,43],-half,-34,2*half,16);
   clothShade(half,25,false,fitted.pants);
  });
 }
 function sleeve(path){
  if(tee.paintedTop)return paintedSleeve(path);
  if(tee.long)return longSleeve(path);
  const [a,b]=path,r=raised(path);
  const reach=Math.min(tee.sleeve,length(a,b)*.72)-6*r;
  const w=tee.cuff+r*1.6;
  local(...a,angle(a,b),()=>{
   ctx.beginPath();ctx.moveTo(-w,reach-3);
   ctx.bezierCurveTo(-w-2,reach*.38,-31,-22,0,-23);
   ctx.bezierCurveTo(30,-23,w+2,reach*.42,w,reach-3);
   ctx.quadraticCurveTo(1,reach+5,-w,reach-3);ctx.closePath();ctx.clip();
   patch(tee,...tee.views[back?"rearSleeve":"sleeve"],-29,-24,58,reach+27);
   const shade=ctx.createLinearGradient(-27,0,27,0);
   shade.addColorStop(0,stripeTint(tee,"#43131360"));shade.addColorStop(.52,"#fff4c809");shade.addColorStop(1,stripeTint(tee,"#55191d80"));
   ctx.fillStyle=shade;ctx.fillRect(-30,-25,60,74);
   ctx.beginPath();ctx.moveTo(-27,reach-6);ctx.quadraticCurveTo(0,reach+3,27,reach-6);
   ctx.strokeStyle=stripeTint(tee,"#91202e");ctx.lineWidth=4;ctx.stroke();
   ctx.strokeStyle=stripeTint(tee,"#f090775e");ctx.lineWidth=.65;ctx.stroke();
  });
 }
 // The rear hood is approved. Its existing art and transform stay exact.
 // Profile hood is now sewn into the native side torso art, rendered before
 // the near arm. There is deliberately no superimposed profile hood piece.
 function loweredHood(){
  const img=textureFor(tee);if(!img||!tee.hood||!back)return;
  local(tx,ty,trunk,()=>{
   local(0,-18,Math.PI,()=>ctx.drawImage(img,...tee.panels.hoodBack,-58,-85,116,85));
  });
 }
 // Independent lower wool panels: the waist seam stays pinned to the trunk.
 // The lower edge follows the projected thighs with limited motion/shortening
 // in crouch, while the actual directional folds, hem and vent remain painted.
 function coatTail(img,rows,h,width,center,slope){
  const rotate=(leg)=>{
   const dx=leg[1][0]-leg[0][0],dy=leg[1][1]-leg[0][1],l=Math.max(1,Math.hypot(dx,dy));
   return [(dx*Math.cos(trunk)+dy*Math.sin(trunk))/l,(-dx*Math.sin(trunk)+dy*Math.cos(trunk))/l];
  };
  const n=rotate(nearLeg),f=rotate(farLeg);
  const reach=Math.max(Math.abs(n[0]),Math.abs(f[0]));
  const tall=Math.max(0,Math.min(1,(n[1]+f[1])*.5));
  const len=tee.coatLength*(.68+.32*tall);
  const shift=side?Math.max(-24,Math.min(24,(n[0]+f[0])*15)):0;
  const flare=(side?7:10)+reach*5;
  const y0=h-7;
  // Strips are continuous, with fractional overlap to avoid sampling seams.
  // Both top and lower art match at the unwarped waist.
  ctx.save();
  ctx.transform(1,slope,0,1,0,-center*slope);
  const slices=rows.length;
  for(let i=0;i<slices;i++){
   const a=i/slices,b=(i+1)/slices,m=(a+b)*.5,t=m*m*(3-2*m);
   const cx=center+shift*t,half=width+flare*t;
   const destY=y0+(len+7)*a,destH=(len+7)*(b-a);
   ctx.drawImage(img,...rows[i],cx-half,destY,half*2,destH+(i<slices-1?.78:0));
  }
  ctx.restore();
 }
 function knitTorso(){
  const span=length(spine[0],spine[2]);
  const armLift=(raised(arm)+raised(farArm))*.5;
  const thigh=leg=>Math.sin(trunk-angle(leg[0],leg[1]));
  const forward=Math.max(0,thigh(nearLeg),thigh(farLeg));
  const behind=Math.max(0,-thigh(nearLeg),-thigh(farLeg));
  const bend=forward*forward;
  const h=span+tee.drop-6*armLift-4*bend;
  const width=side?tee.width+3*forward+2*behind:68;
  const center=side?4+6*forward-5*behind:0;
  const slope=side?(4*behind-9*bend-2*forward)/width:3*(raised(farArm)-raised(arm))/width;
  local(tx,ty,trunk,()=>{
   const L=center-width,R=center+width;
   const hem=x=>h+(x-center)*slope;
   const shoulder=side?39:54;
   const waist=(spine[1][0]-tx)*Math.cos(trunk)+(spine[1][1]-ty)*Math.sin(trunk);
   const direction=back?"back":side?"side":"front";
   if(chain&&side){
    const shape={long:tee.long,shoulder,waist,span,width,right:R,bottom:hem(R)-4};
    necklaceEdge=y=>profileChestEdge(y,shape);
   }
   if(side&&tee.hood){
    const sideImg=textureFor({...tee,atlas:tee.sideAtlas});
    if(sideImg){
     // The full native profile includes the hood joined to the collar.
     // Map the main hem (source x=105..660) to the same body width. The
     // hood projects beyond the back edge rather than covering the arm.
     const sx=(width*2)/555;
     ctx.transform(1,slope,center/(h+38),1,0,-center*slope);
     ctx.drawImage(sideImg,-width-105*sx,-35,682*sx,h+39);
     return;
    }
   }
   if(tee.coat){
    const img=textureFor(tee);
    if(img)coatTail(img,tee.panels.coatTail[direction],h,width,center,slope);
   }
   ctx.beginPath();
   if(tee.long){
    ctx.moveTo(-shoulder-4,5);
    const rise=side?-39:-30;
    ctx.bezierCurveTo(-shoulder-2,rise,shoulder+2,rise,shoulder+4,5);
   }else{
    ctx.moveTo(-shoulder,-19);
   ctx.quadraticCurveTo(0,-28,shoulder,-19);
   }
   ctx.bezierCurveTo(shoulder+9,4,waist+width-4,span*.68,R,hem(R)-4);
   ctx.quadraticCurveTo(R,hem(R),R-4,hem(R));
   ctx.quadraticCurveTo(center,h+8,L+4,hem(L));
   ctx.quadraticCurveTo(L,hem(L),L,hem(L)-4);
   ctx.bezierCurveTo(waist-width+2,span*.6,-shoulder-8,3,tee.long?-shoulder-4:-shoulder,tee.long?5:-19);
   ctx.closePath();ctx.clip();
   if(tee.paintedTop){
    const img=textureFor(tee);if(!img)return;
    let rect=tee.panels[direction];
    if(tee.coat)rect=tee.panels.coatUpper[direction];
    // The full torso is a true directional painting; the underlay is the same
    // woven source and is solely used to fill the articulated silhouette.
    ctx.drawImage(img,...tee.panels.material,L-12,-42,2*width+24,h+65);
    ctx.save();ctx.transform(1,slope,center/(h+38),1,0,-center*slope);
    ctx.drawImage(img,...rect,-width-2,-35,2*width+4,h+39);
    paintShirtPrint(ctx,tee,view,width,h);
    ctx.restore();return;
   }
   ctx.fillStyle=tee.long&&colorsFor(tee.id)[0]!==sunPalette.defaults[0]?wardrobeTint(tee,0,"#e1a91a"):stripeTint(tee,"#a11c2a");ctx.fillRect(-85,-28,170,h+55);
   ctx.save();ctx.transform(1,slope*.65,center/(h+24),1,0,-center*slope*.65);
   if(tee.long){
    fabric(tee,22,855,359,345,-90,-40,180,h+65);
    // Hide the rear neck binding beneath the chin, keeping the hem fixed.
    if(!back&&!side){
     const top=hy+205-ty;
     fabric(tee,876,421,340,309,-width,top,width*2,h-7-top);
    }
    ctx.restore();ctx.save();
    ctx.beginPath();ctx.moveTo(L,hem(L)-13);
    ctx.quadraticCurveTo(center,h-5,R,hem(R)-13);
    ctx.lineTo(R,h+32);ctx.lineTo(L,h+32);ctx.closePath();ctx.clip();
    ctx.transform(1,slope,0,1,center,h);
    fabric(tee,890,748,282,39,-width,-13,2*width,18);
   }else patch(tee,...tee.views[back?"ladder":"side"],-width-8,-34,width*2+16,h+39);
   ctx.restore();
   const shade=ctx.createLinearGradient(L,0,R,0);
   for(const [at,color] of [[0,"#40121e78"],[.25,"#7f29341c"],[.6,"#fff3c512"],[1,"#50102055"]])shade.addColorStop(at,stripeTint(tee,color));
   ctx.fillStyle=shade;ctx.fillRect(-85,-30,170,h+60);
   const seam=(offset,color,size)=>{
    ctx.beginPath();ctx.moveTo(L,hem(L)-offset);ctx.quadraticCurveTo(center,h+8-offset,R,hem(R)-offset);
    ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
   };
   if(tee.long){seam(1,wardrobeTint(tee,1,"#9f510b66"),3);return}
   seam(2,stripeTint(tee,"#7d142986"),5);seam(4,stripeTint(tee,"#f8b39588"),.65);
   paintShirtPrint(ctx,tee,view,width,h);
  });
 }
 if(layer!=="body"&&layer!=="near"&&worn.has("shirt")&&(side||climbing))sleeve(farArm);
 if(worn.has("shirt")&&climbing)sleeve(arm);
 const straight=view==="front"||view==="back";
 const top=worn.has("shirt");
 // Rear view: arms are on the far side of the visible back. Their inner
 // sleeve seams and any overlapping palms are occluded by the torso, not
 // pasted in front. The hips/jeans also obscure only the parts of hands
 // that actually lie inside their visible rear silhouette.
 const rearPainted=view==="back"&&top&&tee.paintedTop;
 const rearShort=view==="back"&&top&&!tee.paintedTop&&!tee.long;
 if(rearPainted){paintedSleeve(farArm);paintedSleeve(arm)}
 if(rearShort)for(const sign of [-1,1])rearShortSleeve(sign);
 const protectArms=straight&&!rearPainted&&(top||worn.has("pants"));
 // Cut holes in the clothing only. Do not copy, mirror or repaint body pixels.
 if(protectArms){
  ctx.save();ctx.beginPath();ctx.rect(-500,-500,1000,1500);
  for(const sign of [-1,1]){
   ctx.moveTo(sign*105,273+dy);
   ctx.lineTo(sign*47,273+dy);
   ctx.bezierCurveTo(sign*52,295+dy,sign*51,324+dy,sign*48,349+dy);
   ctx.lineTo(sign*48,363+dy);
   ctx.bezierCurveTo(sign*48,374+dy,sign*57,383+dy,sign*68,383+dy);
   ctx.bezierCurveTo(sign*79,383+dy,sign*88,374+dy,sign*88,363+dy);
   ctx.lineTo(sign*105,363+dy);ctx.closePath();
  }
  ctx.clip("evenodd");
 }
 for(const [leg,d] of [[farLeg,-1],[nearLeg,1]]){
  if((d<0&&layer==="near")||(d>0&&layer==="far"))continue;
  if(side&&worn.has("boots")&&!fitted.boots.tall)boot(leg);
  if(worn.has("pants")){if(fitted.pants.paintedBottom){if(side)paintedProfile(leg,d);else paintedLeg(leg,d)}else if(fitted.pants.short)shorts(leg,d);else jeans(leg,d)}
  if(worn.has("boots")&&(!side||fitted.boots.tall))boot(leg);
 }
 if(layer==="far"){if(protectArms)ctx.restore();return;}
 if(worn.has("pants")&&fitted.pants.paintedBottom&&!side)paintedSeat();
 if(worn.has("pants")&&!side&&!fitted.pants.short&&!fitted.pants.paintedBottom){
  local(px,py,angle(spine[0],spine[2])*.38,()=>{
   ctx.beginPath();ctx.roundRect(-67,-22,134,76,[18,18,32,32]);ctx.clip();
   patch(fitted.pants,46,297,38,46,-67,-23,134,78);
   patch(fitted.pants,back?240:44,205,114,87,-67,-23,134,76);
  });
 }
 // The pants keep their original hand-exclusion clip in every straight
 // view. Only the relaxed rear shirt torso now covers the inner sleeves;
 // it is the outermost back surface, not a front-facing arm overlay.
 if(rearShort&&protectArms)ctx.restore();
 if(top&&straight&&!tee.long){
  // Use only the body panel of the flat drawing.
  local(0,ty,0,()=>{
   ctx.beginPath();ctx.moveTo(-54,130);ctx.lineTo(-54,13);ctx.quadraticCurveTo(-54,-25,0,-25);ctx.quadraticCurveTo(54,-25,54,13);ctx.lineTo(54,130);ctx.closePath();ctx.clip();
   if(view==="front")patch(tee,...tee.views.front,-91,-35,182,131+tee.drop);
   else patch(tee,...tee.views.back,-104,-39,208,131+tee.drop);
   paintShirtPrint(ctx,tee,view,54,112);
  });
 }else if(top){knitTorso()}
 if(straight&&(top||worn.has("pants"))){
  if(protectArms&&!rearShort)ctx.restore();
  if(top&&!rearPainted&&!rearShort)for(const sign of [-1,1]){
   if(tee.paintedTop){if(view==="front")frontPaintedSleeve(sign);else paintedSleeve(sign<0?farArm:arm);continue}
   if(tee.long){relaxedSleeve(sign);continue}
   frontShortSleeve(sign);
  }
 }
 if(chain)paintNecklace(ctx,fitted.scarf,tx,ty,trunk,side,back,necklaceEdge);
 if(layer!=="body"&&mask.width===420*u&&side&&(worn.has("pants")||worn.has("shirt")||chain))ctx.drawImage(mask,-210,0,420,512);
 if(layer!=="body"&&worn.has("shirt")&&side)sleeve(arm);
 if(layer!=="body"&&watch)paintWatch(ctx,watch,watchPlacement(back?farArm:arm));
 // A lowered hood sits over the shoulder and back. The original head is
 // restored below, in front of the neck seam, and any scarf remains separate.
 if(top&&tee.hood)loweredHood();
 function scarf(front){
  if(fitted.scarf.chain)return;
  if(fitted.scarf.bow){
   if(front&&!back)local(tx,ty,trunk,()=>{
    if(side)fabric(fitted.scarf,522,443,210,357,32,-20,24,39);
    else fabric(fitted.scarf,7,496,422,260,-28,-19,56,35);
   });
   return;
  }
  const sway=view==="walk"?.12*Math.sin(frame*Math.PI/12):jumpHeads[view]?.[frame]?-.24*Math.sin(frame*Math.PI/59):0;
  const low=view==="swim"||view==="tread"||view==="crawl"||view==="slide";
  const inclination=low?Math.atan2(hx-tx,ty-hy-118):0;
  const collarX=low?hx-100*Math.sin(inclination):hx*.6+tx*.4;
  const collarY=low?hy+118+100*Math.cos(inclination):hy+222;
  local(collarX,collarY,inclination+sway*.48*fitted.scarf.sway,()=>{
   if(front){
    ctx.beginPath();ctx.moveTo(-100,-18);ctx.quadraticCurveTo(0,22,100,-18);ctx.lineTo(100,135);ctx.lineTo(-100,135);ctx.closePath();ctx.clip();
   }
   const item=fitted.scarf;
   const [sx,sy,sw,sh,x,y,w,h]=item.views[back?"back":side?"side":"front"];
   const tuck=view==="slide"?Math.min(1,Math.max(0,-inclination*1.6)):0;
   patch(item,sx,sy,sw,sh,x+20*tuck,y,w-20*tuck,h-43*tuck);
  });
 }
 if(worn.has("scarf"))scarf(false);
 if(worn.has("shirt")||worn.has("scarf")){
  if(view==="walk"||view==="leap")ctx.drawImage(art["walk-joined-0"],0,0,326,232,hx-163,hy-1,326,232);
  else ctx.drawImage(art["idle-"+(side?"profile":back?"back":view)+"-head"],hx-163,hy,326,512);
 }
 if(worn.has("scarf"))scarf(true);
 if(worn.has("cap")){
  const item=fitted.cap;
  if(item.bunnyEars){bunnyEarFrame(ctx,item,view,frame,hx,hy,ms,back,side);return}
  if(item.headphones){headphoneFrame(ctx,item,view,frame,hx,hy,side);return}
  if(item.antennae){antennaFrame(ctx,item,view,frame,hx,hy,ms,back,side);return}
  if(item.brimmed){
   const v=back?"back":side?"side":"front",sprite=brimmedHatFrame(item,v);
   if(!sprite)return;
   const [,,,,x,y,w,h]=item.views[v];
   ctx.drawImage(sprite,hx+x,hy+y,w,h);return;
  }
  if(item.crown||item.perched){
   const img=textureFor(item);if(!img)return;
   const [sx,sy,sw,sh,x,y,w,h]=item.views[back?"back":side?"side":"front"];
   ctx.drawImage(img,sx,sy,sw,sh,hx+x,hy+y,w,h);return;
  }
  if(item.frog){
   // Only the forward edge of the folded brim is visible on the head.
   local(hx,hy,0,()=>{
    if(!back){
     ctx.beginPath();ctx.moveTo(-130,-80);ctx.lineTo(130,-80);
     if(side){
      ctx.lineTo(126,46);ctx.quadraticCurveTo(124,60,112,63);
      ctx.quadraticCurveTo(0,83,-109,84);ctx.quadraticCurveTo(-123,84,-126,62);
     }else{
      ctx.lineTo(124,54);ctx.quadraticCurveTo(123,75,108,75);
      ctx.quadraticCurveTo(0,71,-108,75);ctx.quadraticCurveTo(-123,75,-124,54);
     }
     ctx.closePath();ctx.clip();
    }
    if(side)fabric(item,430,10,388,362,-125,-72,250,169);
    else fabric(item,back?824:2,23,421,350,-124,-71,248,168);
   });
   return;
  }
  const [sx,sy,sw,sh,x,y,w,h]=item.views[back?"back":side?"side":"front"];
  if(view==="front"){
   local(hx+x,hy+y,0,()=>{
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w,0);ctx.lineTo(w,h);
    ctx.lineTo(231,168);ctx.bezierCurveTo(203,160,174,143,134,143);
    ctx.bezierCurveTo(94,143,65,161,39,168);ctx.lineTo(0,h);ctx.closePath();ctx.clip();
    patch(item,sx,sy,sw,sh,0,0,w,h);
   });
  }else patch(item,sx,sy,sw,sh,hx+x,hy+y,w,h);
 }
}

// Do not draw the underlying feet through the boot silhouette. Clip only
// the body sprite, leaving scenery and the existing arm mask untouched.
function walkBody(c,i,x=0,y=0){
 const img=art["walk-joined-"+i];
 if(!closedShoeWorn())return c.drawImage(img,x-163,y,326,512);
 c.save();c.translate(x,y);
 c.beginPath();c.rect(-163,0,326,398);
 if((!worn.has("pants")||fitted.pants.short)){
  for(const leg of tracks.walk[i].slice(1,3)){
   const [,k,[ax,ay]]=leg;
   const d=Math.hypot(ax-k[0],ay-k[1]),u=(ax-k[0])/d,v=(ay-k[1])/d;
   const pt=(s,w)=>[k[0]+s*u+w*v,k[1]+s*v-w*u];
   c.moveTo(...pt(-35,-31));c.lineTo(...pt(-35,31));
   c.lineTo(...pt(d-44,22));c.lineTo(ax+16,ay-18);
   c.lineTo(ax-17,ay-18);c.lineTo(...pt(d-44,-22));c.closePath();
  }
 }
 c.clip();shod(c,"walk",i,()=>c.drawImage(img,-163,0,326,512));c.restore();
}

// Shoe-only visibility mask on the source sprite, before compositing.
// Each foot is subtracted independently so crossing feet never cancel.
// One shared occluder for the far sneaker and its foot cutout.
// The edge retreats under the near collar, which is painted last.
function foregroundShin(c,leg){
 const [,k,a]=leg;
 const theta=Math.atan2(a[1]-k[1],a[0]-k[0]);
 const d=Math.hypot(a[0]-k[0],a[1]-k[1]);
 const pt=(t,w)=>[k[0]+t*Math.cos(theta)-w*Math.sin(theta),k[1]+t*Math.sin(theta)+w*Math.cos(theta)];
 c.moveTo(...pt(0,-22));
 c.quadraticCurveTo(...pt(d*.42,-22),...pt(d-15,-19));
 c.lineTo(...pt(d-15,19));
 c.quadraticCurveTo(...pt(d*.42,22),...pt(0,22));
 c.bezierCurveTo(...pt(-29,22),...pt(-29,-22),...pt(0,-22));
 c.closePath();
}
function idleFootPaint(c,view,paint){
 if(!closedShoeWorn()||!fitted.boots.rigid)return paint();
 return shod(c,view,0,paint);
}
function idleShoeLegs(view){
 return view==="side"?[[[5,328],[22,402],[36,482],[59,488]],[[-10,326],[-12,402],[-23,482],[1,488]]]:[-1,1].map(d=>[[30*d,330],[43*d,403],[43*d,482],[50*d,488]]);
}
function shod(c,id,i,paint,layer="both"){
 if(!closedShoeWorn())return paint();
 c.save();
 for(const n of [1,2]){
  if(n===1&&layer==="near"||n===2&&layer==="far")continue;
  const leg=tracks[id]?.[i]?.[n]||idleShoeLegs(id)[n-1];
  const [,k,[x,y],[u,v]]=leg;
  const a=Math.atan2(v-y,u-x);
  c.beginPath();c.rect(-500,-600,1050,1300);
  for(let j=0;j<26;j++){
   const t=a-Math.PI*(.5+(j>12?1:0)+(j%13)/12);
   const r=j>12?20:id==="walk"?27:23;
   const X=(j>12?u:x)+r*Math.cos(t),Y=(j>12?v:y)+r*Math.sin(t);
   if(j)c.lineTo(X,Y);else c.moveTo(X,Y);
  }
  c.closePath();
  // Opposite winding subtracts the far foot only outside the nearer leg.
  if(n===1&&layer==="both"&&!["ladder","front","back"].includes(id)&&(!worn.has("pants")||fitted.pants.short))foregroundShin(c,tracks[id]?.[i]?.[2]||idleShoeLegs(id)[1]);
  c.clip("nonzero");
 }
 paint();c.restore();
}