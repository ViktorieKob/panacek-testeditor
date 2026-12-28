"use strict";

function editorStairCount(height) {
  return Math.max(2,Math.min(16,Math.ceil(height/20)));
}

const editorBrushStrokeCache=new WeakMap();
function editorSmoothBrushPoints(points,amount){
  if(!amount||points.length<3)return points;
  const pull=amount/100*.65;
  let path=points;
  for(let pass=0;pass<4;pass++){
    path=path.map((point,i)=>{
      if(i===0||i===path.length-1)return point;
      const before=path[i-1],after=path[i+1];
      return {x:point.x+((before.x+after.x)/2-point.x)*pull,y:point.y+((before.y+after.y)/2-point.y)*pull};
    });
  }
  return path;
}
function editorBrushHull(points){
  points.sort(([x,y],[a,b])=>x-a||y-b);
  function halfHull(ordered){
    const hull=[];
    for(const point of ordered){
      while(hull.length>1){
        const a=hull.at(-2),b=hull.at(-1);
        if((b[0]-a[0])*(point[1]-a[1])>(b[1]-a[1])*(point[0]-a[0]))break;
        hull.pop();
      }
      hull.push(point);
    }
    return hull.slice(0,-1);
  }
  return [...halfHull(points),...halfHull(points.reverse())];
}
function editorBrushPaths(points,isStart=point=>point.start){
  const paths=[];
  for(const point of points){
    if(!paths.length||isStart(point))paths.push([]);
    paths.at(-1).push(point);
  }
  return paths;
}
function editorBrushSamples(points,rx,ry,limit=512){
  const samples=[points[0]];
  const length=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot((p.x-points[i].x)/rx,(p.y-points[i].y)/ry),0);
  const spacing=Math.max(.82,length/Math.max(1,limit-1));
  let remaining=spacing;
  for(let i=1;i<points.length&&samples.length<limit;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx/rx,dy/ry);
    let at=remaining;
    for(;at<=distance&&samples.length<limit;at+=spacing){
      samples.push({x:a.x+dx*at/distance,y:a.y+dy*at/distance});
    }
    remaining=at-distance;
  }
  if(samples.at(-1)!==points.at(-1))samples.push(points.at(-1));
  return samples;
}
const editorBrushVariants=[
  ["grassLow","Nízká tráva","grass","solid","grassLow"],
  ["grassTall","Vysoká tráva","grass","solid","grassTall"],
  ["grassDense","Hustá tráva","grass","solid","grassDense"],
  ["clover","Jetel","grass","solid","clover"],
  ["shrubFlowers","Kvetoucí křoví","shrub","solid","shrub"],
  ["snowPowder","Prašný sníh","snow","snow","snowMounds"],
  ["snowPacked","Ušlapaný sníh","snow","snow","square"],
  ["snowDrift","Sněhové závěje","snow","snow","snowMounds"],
  ["iceRough","Hrubý led","ice","ice","iceShard"],
  ["iceShard","Ledové úlomky","ice","ice","iceShard"],
  ["soilPebbles","Hlína s kamínky","soil","solid","round"],
  ["soilClods","Hrudkovitá hlína","soil","solid","snowMounds"]
];
const editorDecorativeBrushShapes=[
  ["grassLow","Nízká stébla"],["grassTall","Vysoká stébla"],["grassDense","Hustá stébla"],
  ["clover","Jetelové lístky"],["snowMounds","Zaoblené závěje"],["iceShard","Lomené úlomky"]
];
const editorGrassBrushShapes=new Set(["grass","grassLow","grassTall","grassDense","clover"]);
function editorBrushStrokePolygons(block){
  const stroke=block.brushStroke;
  let cache=editorBrushStrokeCache.get(stroke);
  if(!cache){
    const pieces=[],paths=editorBrushPaths(stroke.points);
    const {rx,ry,shape}=stroke;
    const circle=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)]);
    const square=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const grass=editorGrassBrushShapes.has(shape),shrub=shape==="shrub";
    const stamp=grass?circle.map(([x,y])=>[x,y*.3+.58]):
      shrub?circle.map(([x,y])=>[x,y*.63+.26]):
      shape==="snowMounds"?circle.map(([x,y])=>[x,y*.65+.26]):
      shape==="iceShard"?[[-1,.35],[-.35,-.86],[.5,-.65],[1,.55],[.23,1],[-.68,.78]]:shape==="square"?square:circle;
    const at=(p,shape)=>shape.map(([x,y])=>[p.x+x*rx,p.y+y*ry]);
    for(const path of paths){
      const points=editorSmoothBrushPoints(path,stroke.smoothing||0);
      const stamps=points.map(point=>at(point,stamp));
      if(stamps.length===1)pieces.push(stamps[0]);
      else for(let i=1;i<stamps.length;i++)pieces.push(editorBrushHull([...stamps[i-1],...stamps[i]]));
      if(grass||shrub){
        const samples=editorBrushSamples(points,rx,ry,Math.ceil(512/paths.length));
        for(const [i,point] of samples.entries()){
          const variant=(i%3)*.10;
          if(shape==="clover"){
            for(const [dx,dy,size] of [[-.35,-.02,.37],[.02,-.35,.35],[.4,.03,.35]])
              pieces.push(at(point,circle.map(([x,y])=>[dx+x*size,dy+y*size+variant])));
          }else if(grass){
            const blades=[[[-.96,-.54+variant],[-.21,.61],[-.70,.66]],[[-.13,-1],[.24,.68],[-.35,.76]],
              [[.74,-.70+variant],[.56,.64],[.10,.70]]];
            if(shape==="grassDense")blades.push([[.95,-.26],[.84,.63],[.42,.72]],[[-.66,-.91],[-.5,.57],[-.8,.66]]);
            const height=shape==="grassLow"?.45:shape==="grassDense"?.86:1;
            for(const blade of blades)pieces.push(at(point,blade.map(([x,y])=>[x,.69+(y-.69)*height])));
          }else{
            for(const [dx,dy,size] of [[-.43,-.23,.52],[.08,-.48,.5],[.45,-.12,.48]]){
              pieces.push(at(point,circle.map(([x,y])=>[dx+x*size,dy+y*size+variant])));
            }
          }
        }
      }
    }
    cache={pieces};
    editorBrushStrokeCache.set(stroke,cache);
  }
  const pose=[block.x,block.y,block.w,block.h,block.angle,block.flipX,block.flipY];
  if(!cache.pose||pose.some((value,i)=>value!==cache.pose[i])){
    cache.pose=pose;
    cache.polygons=editorTransformBlockPolygons(block,cache.pieces.map(poly=>poly.map(([x,y])=>[x*block.w,y*block.h])));
  }
  return cache.polygons;
}

// Shapes use local coordinates. The same outlines drive drawing, picking and collisions.
// The collision rectangles and the painted shaft share the same local dimensions.
function editorColumnParts(block){
  const {w,h}=block;
  const band=Math.min(16,h/4);
  const inset=Math.min(9,w/6);
  if(block.columnStyle==="plain")return [[0,0,w,h]];
  return [[0,0,w,band],[inset,band,w-2*inset,h-2*band],[0,h-band,w,band]];
}

function editorIsColumn(block){
  return block.type==="block"&&block.shape==="rect"&&!block.coverageGeometry&&
    ["plain","classic","fluted"].includes(block.columnStyle);
}

function editorColumnFinish(ctx,block){
  const {w,h}=block;
  const parts=editorColumnParts(block);
  ctx.save();
  editorBlockMaterialFrame(ctx,block);
  for(const [x,y,width,height] of parts){
    const edge=Math.min(width/4,6);
    const shade=ctx.createLinearGradient(x,0,x+width,0);
    shade.addColorStop(0,"#15101c77");
    shade.addColorStop(edge/width,"#ffffff28");
    shade.addColorStop(.5,"#ffffff06");
    shade.addColorStop(1-edge/width,"#17122138");
    shade.addColorStop(1,"#17122199");
    ctx.fillStyle=shade;
    ctx.fillRect(x,y,width,height);
    ctx.fillStyle="#22162480";
    ctx.fillRect(x,y+height-2,width,2);
    if(y>0){
      ctx.fillStyle="#fff6d760";
      ctx.fillRect(x,y,width,1.5);
    }
  }
  if(block.columnStyle==="fluted"){
    const [x,y,width,height]=parts[1];
    const count=Math.max(2,Math.round(width/15));
    for(let i=1;i<count;i++){
      const left=x+i*width/count;
      ctx.fillStyle="#140f2066";
      ctx.fillRect(left-2,y,3,height);
      ctx.fillStyle="#ffffff55";
      ctx.fillRect(left+1,y,1,height);
    }
    const bands=Math.floor(height/85);
    for(let i=1;i<=bands;i++){
      const top=y+height*i/(bands+1)-3;
      ctx.fillStyle="#1a1428a0";
      ctx.fillRect(x,top,width,7);
      ctx.fillStyle="#fff5c788";
      ctx.fillRect(x,top+1,width,2);
    }
  }
  ctx.restore();
}

function editorLandformParts(block){
  const {w,h}=block;
  const rectangle=(left,top,right,bottom)=>[[left,top],[right,top],[right,bottom],[left,bottom]];
  switch(block.landform){
    case "stepStone":
      return [[[0,0],[w,0],[w,h*.5],[w*.8,h],[w*.2,h],[0,h*.5]]];
    case "peak":
      return [[[0,0],[w,0],[w,h*.19],[w*.55,h],[w*.45,h],[0,h*.19]]];
    case "island":
      return [[[0,0],[w,0],[w,h*.25],[w*.84,h*.75],[w*.63,h],[w*.37,h],[w*.16,h*.75],[0,h*.25]]];
    case "ledge":
      return [[[0,0],[w,0],[w,h*.32],[w*.32,h],[0,h]]];
    case "terrace":
      return [rectangle(0,h/2,w/2,h),rectangle(w/2,0,w,h)];
    case "arch":{
      const deck=h*.22;
      const parts=[rectangle(0,0,w,deck)];
      // Chords approximate the arch using convex collision pieces with an open centre.
      const cuts=[0,.17,.22,.29,.39,.5,.61,.71,.78,.83,1];
      const underside=u=>deck+(h-deck)*(1-Math.sqrt(Math.max(0,1-((u-.5)/.33)**2)));
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1],b=cuts[i];
        const poly=[[a*w,deck],[b*w,deck]];
        if(b!==.5)poly.push([b*w,underside(b)]);
        if(a!==.5)poly.push([a*w,underside(a)]);
        parts.push(poly);
      }
      return parts;
    }
  }
  return null;
}

// BEGIN GENERATED ROUNDED HILL v2
// Rounded hill contract v2. Keep generated blocks identical across the five runtimes.
// Convex quadratic crest with a nonzero side wall matching the 80-unit floor.
// The painted cap follows the same walk line and horizontal phase as repeat floors.
const editorHillMaterials={
  "floor-grass":["Tráva na hlíně","trava-a-hlina","#77502e",50],
  "floor-snow":["Sníh na skále","snih-a-skala","#638bac",57],
  "floor-ice":["Led","led","#338fb8",51],
  "floor-forest":["Lesní půda","lesni-puda","#7c5035",62],
  "floor-paving":["Kamenná dlažba","kamenna-dlazba","#74736d",70],
  "floor-planks":["Dřevěná prkna","drevena-prkna","#866143",72],
  "floor-meadow":["Jarní louka","jarni-louka","#6e542e",54],
  "floor-sand":["Suchý písek","suchy-pisek","#ac784c",52],
  "floor-gravel":["Štěrková cesta","sterkova-cesta","#747067",54],
  "floor-amethyst":["Ametystová jeskyně","ametystova-jeskyne","#635078",44],
  "floor-basalt":["Černý čedič","cerny-cadic","#4c5059",44],
  "floor-moss":["Mechové kostky","mechove-kostky","#686b42",42],
  "floor-terracotta":["Terakotové cihly","terakotove-cihly","#99533c",49],
  "floor-steel":["Ocelový plech","ocelovy-plech","#576570",49],
  "floor-concrete":["Betonové panely","betonove-panely","#76756e",49]
};
function editorRoundedHillDepth(h){return Math.min(80,h*.8);}
function editorRoundedHillTop(w,h){
  const segments=24,rise=h-editorRoundedHillDepth(h);
  return Array.from({length:segments+1},(_,i)=>{
    const u=i/segments;
    return [w*u,rise*(2*u-1)**2];
  });
}
function editorRoundedHillPoints(w,h){
  return [...editorRoundedHillTop(w,h),[w,h],[0,h]];
}
function editorRoundedHillCatalog(material=null){
  return Object.entries(editorHillMaterials).filter(([id])=>material===null||material===id)
    .map(([id,[label]])=>({id:id+"-rounded-hill",label:"Zaoblený kopec · "+label,
      section:"Zaoblené kopce",group:"Terén",type:"block",material:id,shape:"roundedHill",w:400,h:180}));
}
const editorHillImages=new Map();
function editorHillImagesFor(id){
  if(typeof editorFloorImagesFor==="function")return editorFloorImagesFor(id);
  if(typeof Image==="undefined"||!Object.hasOwn(editorHillMaterials,id))return [];
  if(!editorHillImages.has(id)){
    const [,file]=editorHillMaterials[id];
    editorHillImages.set(id,["horni-pas","vypln"].map(part=>{
      const image=new Image();image.src="/panacek-testeditor/zkusebna/assets/floors/"+file+"-"+part+".webp";return image;
    }));
  }
  return (typeof SceneArt!=="undefined"?SceneArt.many(editorHillImages.get(id)):editorHillImages.get(id));
}
function editorHillPattern(ctx,image){
  let patterns=editorTilePatterns.get(image);
  if(!patterns){patterns=new WeakMap();editorTilePatterns.set(image,patterns);}
  if(!patterns.has(ctx))patterns.set(ctx,ctx.createPattern(image,"repeat"));
  return patterns.get(ctx);
}
// Clip the solid body to SAT collision. Like repeat floors, the painted cap
// extends up to its calibrated walk line above the collision top.
// Follow each piece of the top with a shared horizontal texture phase; never stretch to fit.
function editorDrawRoundedHill(ctx,block){
  if(block.type!=="block"||block.shape!=="roundedHill"||block.brushStroke||block.coverageGeometry||
    !Object.hasOwn(editorHillMaterials,block.material))return false;
  const [cap,body]=editorHillImagesFor(block.material);
  const loaded=[cap,body].every(image=>image?.complete&&image.naturalWidth);
  const [,,fallback,walkLine]=editorHillMaterials[block.material];
  const scale=editorTextureValue(block,editorTextureControls[2])/100;
  const polygons=editorBlockPolygons(block);
  ctx.save();
  editorOutlinePath(ctx,polygons);ctx.clip();
  // World-relative body repeat, matching the existing floor material renderer.
  ctx.save();ctx.scale(scale,scale);
  const points=polygons.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys);
  ctx.fillStyle=loaded?editorHillPattern(ctx,body)||fallback:fallback;
  ctx.fillRect(left/scale-1,top/scale-1,(right-left)/scale+2,(bottom-top)/scale+2);
  ctx.restore();
  ctx.restore();
  if(loaded){
    ctx.save();
    // The symmetric hill has no distinct horizontally mirrored outline. Keep the
    // cap sampling in map-x order, exactly like the existing flat/ramp renderer.
    editorBlockMaterialFrame(ctx,{...block,flipX:false});ctx.scale(scale,scale);
    const points=editorRoundedHillTop(block.w,block.h).map(([x,y])=>[x/scale,y/scale]);
    ctx.beginPath();
    ctx.moveTo(0,points[0][1]-walkLine);
    for(const [x,y] of points.slice(1))ctx.lineTo(x,y-walkLine);
    ctx.lineTo(block.w/scale,block.h/scale);ctx.lineTo(0,block.h/scale);ctx.closePath();ctx.clip();
    const phase=block.x/scale;
    ctx.fillStyle=editorHillPattern(ctx,cap)||fallback;
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[nextX,nextY]=points[i];
      const width=nextX-x,slope=(nextY-y)/width;
      ctx.save();
      ctx.transform(1,slope,0,1,0,y-slope*x-walkLine);
      ctx.translate(-phase,0);
      // Tiny overlap avoids antialiased seams between neighboring strips.
      ctx.fillRect(phase+x,0,width+1.25,cap.naturalHeight);
      ctx.restore();
    }
    ctx.restore();
  }
  return true;
}
// Only older runtimes without editorDrawRepeatFloor use this compatibility path.
function editorDrawHillNeighborFloor(ctx,block){
  if(typeof editorDrawRepeatFloor==="function"||block.type!=="block"||block.shape!=="rect"||
      block.workshop||block.brushStroke||block.terrainSprite||block.coverageGeometry||block.landform||
      block.columnStyle||editorCornerRadii(block).some(Boolean)||!Object.hasOwn(editorHillMaterials,block.material))return false;
  const [cap,body]=editorHillImagesFor(block.material);
  const loaded=[cap,body].every(image=>image?.complete&&image.naturalWidth);
  const [,,fallback,walkLine]=editorHillMaterials[block.material];
  const scale=editorTextureValue(block,editorTextureControls[2])/100;
  const polygons=editorTerrainOutlines(block),points=polygons.flat();
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys);
  ctx.save();editorOutlinePath(ctx,polygons);ctx.clip();ctx.scale(scale,scale);
  ctx.fillStyle=loaded?editorHillPattern(ctx,body)||fallback:fallback;
  ctx.fillRect(left/scale-1,top/scale-1,(right-left)/scale+2,(bottom-top)/scale+2);ctx.restore();
  if(loaded){
    ctx.save();editorBlockMaterialFrame(ctx,{...block,flipX:false});ctx.scale(scale,scale);
    const w=block.w/scale,h=block.h/scale,phase=block.x/scale;
    ctx.beginPath();ctx.rect(0,-walkLine,w,h+walkLine);ctx.clip();
    ctx.fillStyle=editorHillPattern(ctx,cap)||fallback;
    ctx.translate(0,-walkLine);ctx.translate(-phase,0);ctx.fillRect(phase,0,w,cap.naturalHeight);ctx.restore();
  }
  return true;
}
// END GENERATED ROUNDED HILL v2

function editorBlockPolygons(block) {
  if(block.landform&&block.shape==="rect"&&!block.coverageGeometry){
    const parts=editorLandformParts(block);
    if(parts)return editorTransformBlockPolygons(block,parts);
  }
  if(block.columnStyle&&editorIsColumn(block)){
    const parts=editorColumnParts(block).map(([x,y,w,h])=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
    return editorTransformBlockPolygons(block,parts);
  }
  if(block.walkwayPolygons)return editorTransformBlockPolygons(block,block.walkwayPolygons);
  if(block.workshop&&typeof workshopCollision==="function")
    return editorTransformBlockPolygons(block,workshopCollision(block));
  if(block.brushStroke)return editorBrushStrokePolygons(block);
  const sprite=typeof editorTerrainSprite==="function"?editorTerrainSprite(block):null;
  if(sprite)return editorTransformBlockPolygons(block,(sprite.walkFootprint||sprite.footprint).map(poly=>poly.map(([x,y])=>[x*block.w,y*block.h])));
  if(block.coverageGeometry){
    const source=editorBlockPolygons({...block.coverageGeometry,coverageGeometry:null});
    const mask=editorBlockPolygons({...block,coverageGeometry:null,shape:"rect",flipX:false,flipY:false})[0];
    return source.map(p=>editorClipPolygon(p,mask)).filter(p=>p.length>=3);
  }
  if(block.shape==="roundedHill")return editorTransformBlockPolygons(block,[editorRoundedHillPoints(block.w,block.h)]);
  const {w,h}=block;
  let pieces;
  if(block.shape==="ramp") pieces=[[[0,h],[w,0],[w,h]]];
  else if(block.shape==="steps") {
    const count=editorStairCount(h);
    pieces=Array.from({length:count},(_,i)=>{
      const x=w*i/count,y=h*(1-(i+1)/count);
      return [[x,y],[w*(i+1)/count,y],[w*(i+1)/count,h],[x,h]];
    });
  } else pieces=[[[0,0],[w,0],[w,h],[0,h]]];
  return editorTransformBlockPolygons(block,pieces);
}

function editorTransformBlockPolygons(block,pieces){
  const {w,h}=block;
  pieces=pieces.map(piece=>piece.map(([x,y])=>[block.flipX?w-x:x,block.flipY?h-y:y]));
  if(Boolean(block.flipX)!==Boolean(block.flipY))pieces=pieces.map(piece=>piece.reverse());
  const angle=(block.angle||0)*Math.PI/180;
  const cos=Math.cos(angle),sin=Math.sin(angle);
  return pieces.map(piece=>piece.map(([x,y])=>[
    block.x+w/2+(x-w/2)*cos-(y-h/2)*sin,
    block.y+h/2+(x-w/2)*sin+(y-h/2)*cos
  ]));
}

const editorRoundableProps=new Set(["crate","oneWay","moving","lift","bridge","echo","rotating","dropBlock","boulder"]);

function editorCornerRadius(value){
  return Number.isFinite(value)?Math.min(100,Math.max(0,value)):0;
}

function editorCornerMode(value){return value==="top"||value==="bottom"?value:"all";}

function editorCornerRadii(object,fallback=0){
  if(Array.isArray(object.cornerRadii))return [0,1,2,3].map(i=>editorCornerRadius(object.cornerRadii[i]));
  const radius=editorCornerRadius(object.cornerRadius)||fallback;
  const mode=editorCornerMode(object.cornerMode);
  return [mode==="bottom"?0:radius,mode==="bottom"?0:radius,mode==="top"?0:radius,mode==="top"?0:radius];
}

function editorCornerIndex(right,bottom){return bottom?(right?2:3):(right?1:0);}

function editorVisibleCorner(object,index){
  const turn=Math.round((object.angle||0)/90);
  return ((index+turn)%4+4)%4;
}

function editorCornerSlot(object,visibleIndex){
  const turn=Math.round((object.angle||0)/90);
  const local=((visibleIndex-turn)%4+4)%4;
  return editorCornerIndex((local===1||local===2)!==Boolean(object.flipX),(local>=2)!==Boolean(object.flipY));
}

function editorRoundable(object){
  return object&&(object.type==="block"||object.type==="crumble"||editorRoundableProps.has(object.type));
}

function editorRoundPolygon(points,radius,roundCorner=()=>true){
  if(!radius)return points;
  return points.flatMap(([x,y],i)=>{
    const requested=typeof radius==="function"?radius(x,y,i):roundCorner(x,y,i)?radius:0;
    if(!requested)return [[x,y]];
    const previous=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
    const before=Math.hypot(previous[0]-x,previous[1]-y),after=Math.hypot(next[0]-x,next[1]-y);
    if(!before||!after)return [[x,y]];
    const round=Math.min(requested,before*.49,after*.49);
    const start=[x+(previous[0]-x)*round/before,y+(previous[1]-y)*round/before];
    const end=[x+(next[0]-x)*round/after,y+(next[1]-y)*round/after];
    return Array.from({length:7},(_,step)=>{
      const t=step/6,u=1-t;
      return [u*u*start[0]+2*u*t*x+t*t*end[0],u*u*start[1]+2*u*t*y+t*t*end[1]];
    });
  });
}

function editorTerrainOutlines(block){
  if(block.shape==="roundedHill")return editorBlockPolygons(block);
  if(block.workshop||block.terrainSprite||block.columnStyle||block.landform)return editorBlockPolygons(block);
  const radii=editorCornerRadii(block);
  if(!radii.some(Boolean))return editorBlockPolygons(block);
  const localRadius=(x,y)=>radii[editorCornerIndex(x>=block.w/2,y>=block.h/2)];
  const mode=editorCornerMode(block.cornerMode);
  if(block.shape==="steps"&&!block.coverageGeometry){
    const count=editorStairCount(block.h),outline=[[0,block.h]];
    for(let i=0;i<count;i++){
      const y=block.h*(1-(i+1)/count);
      outline.push([block.w*i/count,y],[block.w*(i+1)/count,y]);
    }
    outline.push([block.w,block.h]);
    return editorTransformBlockPolygons(block,[editorRoundPolygon(outline,Array.isArray(block.cornerRadii)?localRadius:(_x,y)=>
      mode==="all"||(mode==="bottom")===(y>=block.h-1e-5)?editorCornerRadius(block.cornerRadius):0)]);
  }
  return editorBlockPolygons(block).map(polygon=>editorRoundPolygon(polygon,(x,y)=>{
    const point=editorLocalPoint(block,{x,y});
    return localRadius(point.x,point.y);
  }));
}

function editorOutlinePath(ctx,polygons){
  ctx.beginPath();
  for(const polygon of polygons){
    ctx.moveTo(...polygon[0]);
    for(const point of polygon.slice(1))ctx.lineTo(...point);
    ctx.closePath();
  }
}

function clipEditorRoundedRect(ctx,x,y,w,h,object,fallback=0){
  if(w<=0||h<=0)return;
  const corners=editorCornerRadii(object,fallback).map(radius=>Math.min(radius,w/2,h/2));
  if(!corners.some(Boolean))return;
  ctx.beginPath();ctx.roundRect(x,y,w,h,corners);ctx.clip();
}

function editorPointInBlock(point,block) {
  return editorBlockPolygons(block).some(polygon=>{
    let inside=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
      const [x,y]=polygon[i],[px,py]=polygon[j];
      if((y>point.y)!==(py>point.y) && point.x<(px-x)*(point.y-y)/(py-y)+x)inside=!inside;
    }
    return inside;
  });
}

// Minimum translation separating an axis-aligned player from a convex terrain piece.
function editorActorPolygon(actor,body){
  const half=actor.halfWidth||12,angle=actor.bodyAngle||0;
  return [[-half,-body],[half,-body],[half,0],[-half,0]].map(([x,y])=>[actor.x+x*Math.cos(angle)-y*Math.sin(angle),actor.y+x*Math.sin(angle)+y*Math.cos(angle)]);
}

function editorBlockContact(actor,body,polygon) {
  // The original SAT axes and tie order are kept exactly. A far, unrotated
  // actor can be rejected without allocating its corners or any SAT axes.
  const angle=actor.bodyAngle||0,half=actor.halfWidth||12;
  if(!angle&&body>=0&&half>=0&&polygon.length){
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const point of polygon){
      left=Math.min(left,point[0]);right=Math.max(right,point[0]);
      top=Math.min(top,point[1]);bottom=Math.max(bottom,point[1]);
    }
    // Strict separation only; the precise original epsilon stays in SAT.
    if(actor.x+half<left||actor.x-half>right||actor.y<top||actor.y-body>bottom)return null;
  }
  const actorPolygon=editorActorPolygon(actor,body);
  const cos=Math.cos(angle),sin=Math.sin(angle);
  let result=null;
  function axis(nx,ny){
    let min=Infinity,max=-Infinity,low=Infinity,high=-Infinity;
    for(const point of polygon){
      const p=point[0]*nx+point[1]*ny;
      min=Math.min(min,p);max=Math.max(max,p);
    }
    for(const point of actorPolygon){
      const p=point[0]*nx+point[1]*ny;
      low=Math.min(low,p);high=Math.max(high,p);
    }
    if(high<=min+.0001||low>=max-.0001)return false;
    const negative=min-high,positive=max-low;
    const depth=Math.abs(negative)<positive?negative:positive;
    if(!result||Math.abs(depth)<result.depth)result={x:nx*depth,y:ny*depth,depth:Math.abs(depth),nx:nx*Math.sign(depth),ny:ny*Math.sign(depth)};
    return true;
  }
  if(!axis(cos,sin)||!axis(-sin,cos))return null;
  for(let i=0;i<polygon.length;i++){
    const next=polygon[(i+1)%polygon.length];
    const dx=next[0]-polygon[i][0],dy=next[1]-polygon[i][1],length=Math.hypot(dx,dy);
    if(length&&!axis(-dy/length,dx/length))return null;
  }
  return result;
}

const editorMaterials={
  grass:{base:"#618647",line:"#2f5032",light:"#acd36a"},
  shrub:{base:"#376846",line:"#213e31",light:"#80a95a"},
  waterworks:{base:"#28363b",line:"#1a292f",light:"#708481"},
  waterworksSteel:{base:"#35484c",line:"#22343a",light:"#91a39b"},
  waterworksWood:{base:"#655448",line:"#3e3a32",light:"#a09178"},
  snow:{base:"#65849c",line:"#354f68",light:"#edf7ff"},
  ancient:{base:"#537d7a",line:"#294e53",light:"#9cc9ae"},
  sand:{base:"#ad8570",line:"#6a5055",light:"#f4cf97"},
  stone:{base:"#4d3e56",line:"#2d2539",light:"#b599b3"},
  brick:{base:"#86524d",line:"#452e36",light:"#d9a080"},
  moss:{base:"#4d6557",line:"#293f3c",light:"#a2bf85"},
  wood:{base:"#815c46",line:"#4c342e",light:"#d5ac79"},
  metal:{base:"#4c6170",line:"#2b3b4e",light:"#adc5d1"},
  crystal:{base:"#73569c",line:"#4a3375",light:"#dbc0ff"}
};

const editorWallMaterials = {
  pastelBrick: {label:"Pudrové cihlové zdivo",base:"#be7d7a",line:"#513040",light:"#efab97"},
  coralBrick: {label:"Korálové zdivo se světlými cihlami",base:"#df655d",line:"#4b2238",light:"#ffd5bf"},
  timberAndSlate: {label:"Dřevěné trámy s břidlicí",base:"#74717e",line:"#272333",light:"#c69b71"},
  emberStone: {label:"Břidlice s oranžovým odleskem",base:"#4a596f",line:"#231f30",light:"#ee9376"},
  burntTerracotta: {label:"Pálené oranžové kameny",base:"#a24e29",line:"#482319",light:"#ed9b52"},
  crackedRedStone: {label:"Popraskané rudé zdivo",base:"#a45043",line:"#48221f",light:"#d88d73"},
  crackedRedStoneWide: {label:"Popraskané rudé zdivo · široký vzor",base:"#a45043",line:"#48221f",light:"#d88d73"},
  grassCobble: {label:"Modré kameny s trávou",base:"#8faab9",line:"#393445",light:"#c8d9dc"},
  mossAshlar: {label:"Tmavé zdivo s mechem",base:"#52606a",line:"#171d24",light:"#97a4a7"},
  ivyBrick: {label:"Cihlová zeď s břečťanem",base:"#b9583e",line:"#594533",light:"#e9c8a9"},
  graphiteCargo: {label:"Grafitový kontejnerový plech",base:"#474a51",line:"#292a31",light:"#71747a"},
  ochreCargo: {label:"Oranžový kontejnerový plech",base:"#b06c39",line:"#573b2d",light:"#da9757"},
  cargoPatchwork: {label:"Stěna z barevných kontejnerů",base:"#817b72",line:"#3c4248",light:"#cea251"},
  honeyPlanks: {label:"Medová prkna se suky",base:"#bb7b37",line:"#5a311c",light:"#e4a95c"},
  roughPlanks: {label:"Hrubá prkna s hřebíky",base:"#855039",line:"#3d251d",light:"#bf8559"},
  concreteWall: {label:"Betonová zeď",base:"#989793",line:"#6d6d6c",light:"#b3b0a8"},
  crackedSquare: {label:"Popraskané čtvercové dlaždice",base:"#abb9c2",line:"#546672",light:"#c4d2da"},
  cutAshlar: {label:"Tesané kamenné kvádry",base:"#9f9d96",line:"#494b4d",light:"#c4c0b4"},
  roundedAshlar: {label:"Oblé kamenné kvádry",base:"#8f9d9a",line:"#545d61",light:"#b2bdb8"},
  stackedStone: {label:"Skládaná kamenná zeď",base:"#9eacae",line:"#475057",light:"#bdcbcb"},
  fieldstoneWall: {label:"Nepravidelné kamenné zdivo",base:"#a2a49a",line:"#30323b",light:"#c0c3b4"},
  darkRockWall: {label:"Tmavá skalní zeď",base:"#70757f",line:"#22242d",light:"#9da3af"},
};
const editorIndustrialMaterials = {
  blueCargo: {label:"Modrý kontejnerový plech",base:"#075697",line:"#081e3a",light:"#65b7e5"},
  rivetedSteel: {label:"Nýtovaný ocelový plech",base:"#494a51",line:"#21202b",light:"#a1a1ae"},
  navyArmor: {label:"Modré ocelové pancéřování",base:"#344f64",line:"#172636",light:"#789bb5"},
  bronzeForge: {label:"Popraskané bronzové pláty",base:"#a86533",line:"#462d22",light:"#daaa67"},
  verdigrisArmor: {label:"Zelené patinované pláty",base:"#395954",line:"#172f30",light:"#849781"},
  graphiteTread: {label:"Tmavý protiskluzový plech",base:"#3f4146",line:"#201f26",light:"#939396"},
};

const editorAtlasMaterials = {
  ...editorWallMaterials,
  ...editorIndustrialMaterials,
  wood: {label:"Dub",base:"#b96d2a",line:"#653c17",light:"#c8905d"},
  birch: {label:"Bříza",base:"#d3b295",line:"#746252",light:"#dcc3ae"},
  walnut: {label:"Ořech",base:"#572e1f",line:"#301911",light:"#7f6055"},
  metal: {label:"Kartáčovaná ocel",base:"#8a8990",line:"#4c4b4f",light:"#a5a5aa"},
  diamondPlate: {label:"Protiskluzový plech",base:"#535157",line:"#2d2d30",light:"#7c7b7f"},
  copper: {label:"Patinovaná měď",base:"#735c44",line:"#3f3325",light:"#948371"},
  plastic: {label:"Modrý plast",base:"#0f46cf",line:"#082772",light:"#4973d9"},
  brick: {label:"Cihla",base:"#a4583d",line:"#5a3021",light:"#b9806b"},
  concrete: {label:"Beton",base:"#97928f",line:"#53504f",light:"#afabaa"},
  basalt: {label:"Čedič",base:"#3c3d45",line:"#212226",light:"#6b6c71"},
  snow: {label:"Sníh",base:"#b3bed7",line:"#626976",light:"#c4cddf"},
  ice: {label:"Led",base:"#4b8cb7",line:"#294d65",light:"#76a7c7"},
  crystal: {label:"Ametyst",base:"#6a3893",line:"#3a1f51",light:"#8e68ac"},
  glass: {label:"Zelené sklo",base:"#266243",line:"#153625",light:"#5b8771"},
  cobblestone: {label:"Žulové kostky",base:"#645a56",line:"#37322f",light:"#89827e"},
  rust: {label:"Rezavý vlnitý plech",base:"#7c4a31",line:"#44291b",light:"#9b7563"},
  sand: {label:"Písek",base:"#c48b45",line:"#6c4d26",light:"#d1a772"},
  soil: {label:"Hlína",base:"#694229",line:"#3a2516",light:"#8d705d"},
  lava: {label:"Lávový kámen",base:"#482d28",line:"#271916",light:"#74605c"},
  cork: {label:"Korek",base:"#b66d34",line:"#643c1d",light:"#c79065"},
  rubber: {label:"Protiskluzová guma",base:"#2b2e36",line:"#18191e",light:"#5e6067"},
  moss: {label:"Kámen s mechem",base:"#585525",line:"#302f14",light:"#807e5a"},
  ceramic: {label:"Keramické dlaždice",base:"#cdb89c",line:"#716556",light:"#d8c8b3"},
  crackedSandstone: {label:"Popraskaný pískovec",base:"#c2874b",line:"#6b4a2a",light:"#cfa377"},
  carbon: {label:"Uhlíkové vlákno",base:"#253553",line:"#141d2e",light:"#59667c"},
};
Object.assign(editorMaterials, editorAtlasMaterials);

const editorAtlasAliases = {
  stone:"basalt", ancient:"cobblestone", waterworks:"concrete",
  waterworksSteel:"metal", waterworksWood:"walnut"
};
const editorWoodMaterials = new Set(["wood","birch","walnut","waterworksWood","honeyPlanks","roughPlanks"]);
const editorMaterialImages = new Map();

const editorContinuousMaterials = new Set([
  "basalt","birch","carbon","ceramic","cobblestone","concrete","copper","cork","crackedSandstone","crystal","diamondPlate","glass",
  "ice","lava","metal","moss","plastic","rubber","sand","snow","soil","walnut","wood",...Object.keys(editorWallMaterials),...Object.keys(editorIndustrialMaterials)
]);

// Source pixels are independent of the in-world size of an irregular pattern.
const editorWideRedStone="crackedRedStoneWide";
const editorWideRedStoneWidth=1536;
const editorWorldMaterialSize = new Map([["burntTerracotta",2048],[editorWideRedStone,3072]]);

function editorMaterialUrl(id) {
  if(id==="pastelBrick")return "/panacek-testeditor/zkusebna/assets/materials/pastelBrick-extended.webp?v=1";
  if(id===editorWideRedStone)id="crackedRedStone";
  const suffix=editorContinuousMaterials.has(id)?"-continuous":/^(brick|rust|rust-top|rust-bottom)$/.test(id)?"-v2":"";
  return "/panacek-testeditor/zkusebna/assets/materials/"+id+suffix+".webp?v="+(id==="burntTerracotta"?361:id==="snow"?162:id==="diamondPlate"?161:160);
}

function editorAtlasMaterial(block) {
  const id = block.material;
  if (block.breakable && id === "stone") return "crackedSandstone";
  if (block.behavior === "ice" && (!id || id === "auto" || id === "snow")) return "ice";
  if (block.behavior === "snow" && (!id || id === "auto")) return "snow";
  return editorAtlasAliases[id] || (Object.hasOwn(editorAtlasMaterials,id) ? id : null);
}

const editorMaterialTints=new WeakMap();
const editorTintedImages=new WeakMap();
const editorTintPalettes=new Map();

function editorMaterialTint(value){
  return typeof value==="string"&&/^#[a-f0-9]{6}$/i.test(value)?value.toLowerCase():"";
}
function editorTintChannels(color){
  return [1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
}
function editorTintShade(luminance,channel){
  const light=luminance/127.5;
  return Math.round(light<=1?channel*light:channel+(255-channel)*(light-1));
}
function editorMaterialPalette(ctx,id){
  const palette=editorAtlasMaterials[id],color=editorMaterialTints.get(ctx);
  if(!palette||!color)return palette;
  const key=id+":"+color;
  if(!editorTintPalettes.has(key)){
    const target=editorTintChannels(color);
    const tint=sample=>{
      const [r,g,b]=editorTintChannels(sample);
      const light=.2126*r+.7152*g+.0722*b;
      return "#"+target.map(channel=>editorTintShade(light,channel).toString(16).padStart(2,"0")).join("");
    };
    if(editorTintPalettes.size>=256)editorTintPalettes.delete(editorTintPalettes.keys().next().value);
    editorTintPalettes.set(key,{...palette,base:tint(palette.base),line:tint(palette.line),light:tint(palette.light)});
  }
  return editorTintPalettes.get(key);
}
function editorTintedImage(image,color){
  if(!color||typeof document==="undefined")return image;
  let variants=editorTintedImages.get(image);
  if(!variants){variants=new Map();editorTintedImages.set(image,variants);}
  if(variants.has(color))return variants.get(color);
  const canvas=document.createElement("canvas");
  canvas.width=image.naturalWidth||image.width;
  canvas.height=image.naturalHeight||image.height;
  const paint=canvas.getContext("2d",{willReadFrequently:true});
  if(!paint)return image;
  paint.drawImage(image,0,0);
  const pixels=paint.getImageData(0,0,canvas.width,canvas.height);
  const data=pixels.data,[red,green,blue]=editorTintChannels(color);
  for(let i=0;i<data.length;i+=4){
    const light=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
    data[i]=editorTintShade(light,red);
    data[i+1]=editorTintShade(light,green);
    data[i+2]=editorTintShade(light,blue);
  }
  paint.putImageData(pixels,0,0);
  if(variants.size>=18)variants.delete(variants.keys().next().value);
  variants.set(color,canvas);
  return canvas;
}
const editorTilePatterns=new WeakMap();
// Use only complete courses from the original texture, with cuts through the mortar.
function editorBuildWideRedStone(image){
  const courses=[
    {top:152,bottom:320,joints:[44,274,348,626]},
    {top:320,bottom:489,joints:[159,319,388,651]},
    {top:489,bottom:666,joints:[11,211,443,518]}
  ];
  const order=[0,2,1,2,0,1,0,2,1,0,2,1,2,0,1,2];
  const canvas=document.createElement("canvas");
  canvas.width=editorWideRedStoneWidth;
  canvas.height=order.reduce((height,key)=>height+courses[key].bottom-courses[key].top,0)/2;
  const paint=canvas.getContext("2d");
  const sourceWidth=image.naturalWidth;
  let seed=7519,y=0;
  for(const key of order){
    const {top,bottom,joints}=courses[key];
    const height=bottom-top;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const stagger=seed%editorWideRedStoneWidth;
    paint.save();
    paint.translate(-stagger,0);
    function drawPiece(sx,width,offset){
      for(const wrap of [0,editorWideRedStoneWidth]){
        paint.drawImage(image,sx,top,width,height,offset/2+wrap,y/2,width/2,height/2);
      }
    }
    let x=0,last=-1;
    for(let section=0;section<4;section++){
      const remaining=[0,1,2,3];
      while(remaining.length){
        // Keep the arrangement stable across previews, reloads and play.
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const eligible=remaining.length>1?remaining.filter(index=>index!==last):remaining;
        const index=eligible[seed%eligible.length];
        remaining.splice(remaining.indexOf(index),1);
        const start=joints[index],end=joints[index+1]??joints[0]+sourceWidth;
        const firstWidth=Math.min(end,sourceWidth)-start;
        drawPiece(start,firstWidth,x);
        if(end>sourceWidth){
          const wrapped=end-sourceWidth;
          drawPiece(0,wrapped,x+firstWidth);
        }
        x+=end-start;
        last=index;
      }
    }
    paint.restore();
    y+=height;
  }
  return canvas;
}

// Preserve the original atlas's exact texture coordinates while avoiding
// repeated sampling of a whole 768px tile for small visible terrain surfaces.
// Native-resolution patches can cross repeat seams using integer pixel copies.
// The eight-pixel guard protects filtering; extreme zoom, other materials
// and rotated/flipped contexts keep the original pattern path.
const editorAtlasPatchMaterials=new Set(["basalt","wood","cobblestone","concrete"]);
const editorAtlasPatchIds=new WeakMap(),editorAtlasPatches=new Map();
let editorAtlasPatchNextId=0;
function editorAtlasPatch(ctx,id,tile,left,top,right,bottom){
  if(!editorAtlasPatchMaterials.has(id)||typeof document==="undefined"||
    !ctx.getTransform||ctx.imageSmoothingQuality==="high"||ctx.globalCompositeOperation!=="source-over")return null;
  const w=tile.naturalWidth||tile.width,h=tile.naturalHeight||tile.height,size=272,guard=8,step=128;
  if(w<512||h<512||right<=left||bottom<=top||right-left>size-2*guard||bottom-top>size-2*guard)return null;
  const m=ctx.getTransform();
  if(Math.abs(m.b)>1e-8||Math.abs(m.c)>1e-8||m.a<.5||m.d<.5)return null;
  const baseX=Math.floor(left/w)*w,baseY=Math.floor(top/h)*h,x=left-baseX,y=top-baseY;
  let extended=false;
  let px=Math.max(0,Math.min(w-size,Math.floor(x/step)*step-guard));
  let py=Math.max(0,Math.min(h-size,Math.floor(y/step)*step-guard));
  // Keep the existing shared grid for interior patches. A surface near a
  // repeat boundary uses the same native pixels, copied across that boundary.
  // Restrict the new seam path to moderate positive scaling (tested range).
  // Outside it the original repeat is retained.
  if(x-px<guard||y-py<guard||right-baseX-px>size-guard||bottom-baseY-py>size-guard){
    if(m.a<1||m.d<1||m.a>3||m.d>3)return null;
    extended=true;
    // Reuse a wrapped grid origin when it still protects the entire fill.
    // Nearby blocks then share the patch even when they cross a repeat seam.
    px=Math.floor((x-guard)/step)*step;py=Math.floor((y-guard)/step)*step;
    if(right-baseX-px>size-guard)px=Math.floor(x)-guard;
    if(bottom-baseY-py>size-guard)py=Math.floor(y)-guard;
    if(right-baseX-px>size-guard||bottom-baseY-py>size-guard)return null;
  }
  const sourceX=(px%w+w)%w,sourceY=(py%h+h)%h;
  let tileId=editorAtlasPatchIds.get(tile);
  if(tileId===undefined){tileId=++editorAtlasPatchNextId;editorAtlasPatchIds.set(tile,tileId);}
  const key=tileId+":"+sourceX+":"+sourceY;
  let patch=editorAtlasPatches.get(key);
  if(patch){editorAtlasPatches.delete(key);editorAtlasPatches.set(key,patch);}
  else{
    const started=globalThis.GamePerf?.stamp();
    const canvas=document.createElement("canvas");canvas.width=canvas.height=size;
    const g=canvas.getContext("2d");if(!g)return null;
    // Each chunk is an integer-coordinate copy, including the repeat seam.
    // No resampling or tinting; leave a guard outside the sampled rectangle.
    const firstW=Math.min(size,w-sourceX),firstH=Math.min(size,h-sourceY);
    for(const [sx,dx,cw] of [[sourceX,0,firstW],[0,firstW,size-firstW]])
      for(const [sy,dy,ch] of [[sourceY,0,firstH],[0,firstH,size-firstH]])
        if(cw&&ch)g.drawImage(tile,sx,sy,cw,ch,dx,dy,cw,ch);
    patch=canvas;editorAtlasPatches.set(key,patch);
    if(editorAtlasPatches.size>32)editorAtlasPatches.delete(editorAtlasPatches.keys().next().value);
    const perf=globalThis.GamePerf;if(perf)perf.count("terrainPatchCold",perf.stamp()-started);
  }
  return {tile:patch,x:baseX+px,y:baseY+py,extended};
}

function editorFillAtlasMaterial(ctx,id,left,top,right,bottom,tint=editorMaterialTints.get(ctx),allowPatch=false) {
  if (!id || typeof Image === "undefined") return false;
  let texture = editorMaterialImages.get(id);
  if (!texture) {
    const image = new Image();
    texture = {image,tile:null};
    editorMaterialImages.set(id,texture);
    image.src = editorMaterialUrl(id);
  }
  (typeof SceneArt!=="undefined"?SceneArt.watch(texture.image):texture.image);
  if (!texture.image.complete || !texture.image.naturalWidth) return false;
  if (!texture.tile) {
    if(id===editorWideRedStone){
      texture.tile=editorBuildWideRedStone(texture.image);
    }else if(editorContinuousMaterials.has(id)){
      // These images already carry their own seamless repeat at native size.
      texture.tile=texture.image;
    }else{
      const width=96,height=id==="brick"?76:96;
      const masonry=id==="brick";
      const tile=document.createElement("canvas");
      tile.width=width*(masonry?1:2);
      tile.height=height*(masonry?1:2);
      const tileCtx=tile.getContext("2d");
      for(const [x,y] of masonry?[[0,0]]:[[0,0],[1,0],[0,1],[1,1]]){
        tileCtx.setTransform(x?-1:1,0,0,y?-1:1,x*width*2,y*height*2);
        tileCtx.drawImage(texture.image,0,0,width,height);
      }
      texture.tile=tile;
    }
  }
  const original=editorTintedImage(texture.tile,tint);
  const atlasPerf=globalThis.GamePerf,atlasStarted=atlasPerf?.stamp();
  const patch=allowPatch&&!tint?editorAtlasPatch(ctx,id,original,left,top,right,bottom):null;
  const tile=patch?.tile||original;
  let patterns=editorTilePatterns.get(tile);
  if(!patterns){patterns=new WeakMap();editorTilePatterns.set(tile,patterns);}
  let pattern=patterns.get(ctx);
  if(!pattern){
    pattern=ctx.createPattern(tile,"repeat");
    if(!pattern)return false;
    patterns.set(ctx,pattern);
  }
  if(patch){
    // Translation changes the tile origin only, not the world position,
    // polygon clip, original scale or sampling quality.
    ctx.save();ctx.translate(patch.x,patch.y);
    ctx.fillStyle=pattern;ctx.fillRect(left-patch.x,top-patch.y,right-left,bottom-top);ctx.restore();
    if(atlasPerf){atlasPerf.count("terrainPatchHit",atlasPerf.stamp()-atlasStarted);if(patch.extended)atlasPerf.count("terrainPatchExtended");}
  }else{
    ctx.fillStyle = pattern;
    ctx.fillRect(left,top,right-left,bottom-top);
    if(atlasPerf)atlasPerf.count("terrainPatternFull",atlasPerf.stamp()-atlasStarted);
  }
  return true;
}

const editorTextureControls=[
  ["textureX","Posun vzoru X (px)",-200,200,0],
  ["textureY","Posun vzoru Y (px)",-200,200,0],
  ["textureScale","Velikost vzoru (%)",25,400,100]
];
function editorTextureValue(object,[key,,min,max,fallback]){
  return Number.isFinite(object[key])?Math.min(max,Math.max(min,object[key])):fallback;
}

function editorPaintMaterial(ctx,block,id,[left,top,right,bottom]){
  if(!id||typeof Image==="undefined")return false;
  const tint=editorMaterialTint(block.materialTint)||editorMaterialTints.get(ctx);
  const [offsetX,offsetY,percent]=editorTextureControls.map(control=>editorTextureValue(block,control));
  const width=id===editorWideRedStone?editorWideRedStoneWidth:editorMaterialImages.get(id)?.image.naturalWidth;
  const worldSize=editorWorldMaterialSize.get(id);
  const scale=percent/100*(worldSize&&width?worldSize/width:1);
  const panel=id==="rust"&&block.shape!=="ramp"&&block.shape!=="steps"&&block.behavior!=="ice"&&block.behavior!=="snow";
  const height=bottom-top;
  ctx.save();
  ctx.translate(offsetX,offsetY);
  ctx.scale(scale,panel?height/96*scale:scale);
  const x=(left-offsetX)/scale,end=(right-offsetX)/scale;
  const yScale=panel?height/96*scale:scale;
  const painted=editorFillAtlasMaterial(ctx,id,x,(top-offsetY)/yScale,end,(bottom-offsetY)/yScale,tint,block.type==="block"&&!panel);
  ctx.restore();
  if(painted&&panel){
    const edge=Math.min(height/4,Math.max(3,8*scale));
    for(const [strip,y] of [["rust-top",top],["rust-bottom",bottom-edge]]){
      ctx.save();
      ctx.translate(offsetX,y);
      ctx.scale(scale,edge/96);
      editorFillAtlasMaterial(ctx,strip,x,0,end,96,tint);
      ctx.restore();
    }
  }
  return painted;
}

// The outline is clipped in world space before the material is painted in local space.
function editorBlockMaterialFrame(ctx,block,anchor=block){
  const angle=(block.angle||0)*Math.PI/180;
  const sx=block.flipX?-1:1,sy=block.flipY?-1:1;
  const dx=block.x+block.w/2-(anchor.x+anchor.w/2);
  const dy=block.y+block.h/2-(anchor.y+anchor.h/2);
  const left=sx*(dx*Math.cos(angle)+dy*Math.sin(angle));
  const top=sy*(-dx*Math.sin(angle)+dy*Math.cos(angle));
  ctx.translate(anchor.x+anchor.w/2,anchor.y+anchor.h/2);
  ctx.rotate(angle);
  ctx.scale(sx,sy);
  ctx.translate(-block.w/2,-block.h/2);
  return [left,top,left+block.w,top+block.h];
}

function editorRenderMaterial(block){
  const id=editorAtlasMaterial(block);
  if(id)return id;
  if(["grass","shrub"].includes(block.material)||block.theme!=="waterworks")return block.material;
  if(block.material==="metal")return "waterworksSteel";
  if(block.material==="wood"&&block.breakable)return "waterworksWood";
  return editorMaterials[block.material]&&block.material.startsWith("waterworks")?block.material:"waterworks";
}
function editorIsSnowSurface(block){
  return block.behavior==="snow"||block.behavior==="solid"&&block.material==="snow";
}

// Share texture alignment only between touching snow pieces on the same render layer.
function editorSnowJoins(blocks,layerFor=()=>0){
  const entries=blocks.filter(block=>!block.brushStroke&&editorIsSnowSurface(block)).map((block,index)=>{
    const outlines=block.surfaceVisual==="coating"?editorCoatingPolygons(block):editorTerrainOutlines(block);
    const points=outlines.flat();
    if(!points.length)return null;
    const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
    const style=[layerFor(block),block.theme==="waterworks",block.surfaceVisual==="coating"?"snow":editorAtlasMaterial(block),
      ...editorTextureControls.map(control=>editorTextureValue(block,control))].join(":");
    return {block,index,outlines,style,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys),neighbors:[]};
  }).filter(Boolean).sort((a,b)=>a.left-b.left);
  const tolerance=.05;
  for(let i=0;i<entries.length;i++){
    const a=entries[i];
    for(let j=i+1;j<entries.length;j++){
      const b=entries[j],x=Math.min(a.right,b.right)-b.left;
      if(x< -tolerance)break;
      const y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
      if(a.style!==b.style||y< -tolerance||Math.max(x,y)<=tolerance)continue;
      a.neighbors.push(b);
      b.neighbors.push(a);
    }
  }
  const joins=new Map();
  for(const entry of entries){
    if(joins.has(entry.block.id)||!entry.neighbors.length)continue;
    const component=new Set([entry]);
    for(const member of component)for(const neighbor of member.neighbors)component.add(neighbor);
    let first=entry,top=entry.top,bottom=entry.bottom;
    for(const member of component){
      if(member.index<first.index)first=member;
      top=Math.min(top,member.top);bottom=Math.max(bottom,member.bottom);
    }
    const origin={x:first.block.x,y:first.block.y};
    for(const member of component){
      joins.set(member.block.id,{origin,top:top-origin.y,bottom:bottom-origin.y,
        neighbors:member.neighbors.flatMap(neighbor=>neighbor.outlines)});
    }
  }
  return joins;
}

// Split a rim at crossings with neighboring snow, sampling just outside the original edge.
function editorExposedSnowSpans(a,b,neighbors){
  if(!neighbors.length)return [[a,b]];
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  const x=a[0]+dy/length*.1,y=a[1]-dx/length*.1,cuts=[0,1];
  for(const polygon of neighbors)for(let i=0;i<polygon.length;i++){
    const [px,py]=polygon[i],[qx,qy]=polygon[(i+1)%polygon.length];
    const sx=qx-px,sy=qy-py,cross=dx*sy-dy*sx;
    if(Math.abs(cross)<1e-8)continue;
    const t=((px-x)*sy-(py-y)*sx)/cross;
    const u=((px-x)*dy-(py-y)*dx)/cross;
    if(t>0&&t<1&&u>=0&&u<=1)cuts.push(t);
  }
  cuts.sort((p,q)=>p-q);
  const spans=[];
  for(let i=1;i<cuts.length;i++){
    const from=cuts[i-1],to=cuts[i],mid=(from+to)/2;
    if(to-from<1e-8||neighbors.some(polygon=>insidePolygon({x:x+dx*mid,y:y+dy*mid},polygon)))continue;
    spans.push([[a[0]+from*dx,a[1]+from*dy],[a[0]+to*dx,a[1]+to*dy]]);
  }
  return spans;
}
function withEditorTerrainOpacity(ctx,block,draw){
  const opacity=editorMotionOpacity(block);
  if(opacity===0)return;
  if(opacity===100){draw();return;}
  ctx.save();
  ctx.globalAlpha*=opacity/100;
  try{draw();}finally{ctx.restore();}
}
function drawEditorBlock(ctx,block,blocks,snowJoin) {
  withEditorTerrainOpacity(ctx,block,()=>drawEditorBlockSurface(ctx,block,blocks,snowJoin));
}
function drawEditorBrushAccents(ctx,block){
  const stroke=block.brushStroke;
  const styles={
    shrubFlowers:["#f3d87c","#eb9fb2",.095],
    clover:["#a8d786","#d5e7ad",.065],
    snowPowder:["#f1f8ff","#cddff0",.085],
    snowPacked:["#afc2d7","#e1ecf5",.05],
    snowDrift:["#f0f8fc","#d2e6f4",.13],
    iceRough:["#d0ecff","#7dbada",.11],
    iceShard:["#c4f1ff","#5a9ec5",.13],
    soilPebbles:["#bcaa94","#766a61",.125],
    soilClods:["#5e3a23","#a37752",.15]
  };
  const style=stroke&&styles[stroke.variant];
  if(!style)return;
  const [a,b,size]=style;
  const radius=Math.min(stroke.rx*block.w,stroke.ry*block.h);
  ctx.save();editorOutlinePath(ctx,editorBlockPolygons(block));ctx.clip();
  const paths=editorBrushPaths(stroke.points);
  const points=paths.flatMap(path=>editorBrushSamples(path,stroke.rx,stroke.ry,Math.ceil(441/paths.length)));
  for(const [i,p] of points.entries()){
    if(i>440)break;
    const u=p.x+Math.sin(i*31.83)*stroke.rx*.48,v=p.y+Math.cos(i*17.27)*stroke.ry*.25;
    const at=editorWorldPoint(block,u*block.w,v*block.h);
    const r=Math.max(.4,radius*size*(.6+(i%4)*.23));
    ctx.beginPath();ctx.fillStyle=i%3?a:b;
    if(stroke.variant==="iceRough"||stroke.variant==="iceShard"){
      ctx.moveTo(at.x-r,at.y);ctx.lineTo(at.x,at.y-r*1.6);ctx.lineTo(at.x+r,at.y);ctx.lineTo(at.x,at.y+r);ctx.closePath();
    }else ctx.ellipse(at.x,at.y,r,r*(i%2?.63:1),i,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}
const editorFloorMaterials={
  "floor-grass":["Tráva na hlíně","trava-a-hlina","#77502e",50],
  "floor-snow":["Sníh na skále","snih-a-skala","#638bac",57],
  "floor-ice":["Led","led","#338fb8",51],
  "floor-forest":["Lesní půda","lesni-puda","#7c5035",62],
  "floor-paving":["Kamenná dlažba","kamenna-dlazba","#74736d",70],
  "floor-planks":["Dřevěná prkna","drevena-prkna","#866143",72],
  "floor-meadow":["Jarní louka","jarni-louka","#6e542e",54],
  "floor-sand":["Suchý písek","suchy-pisek","#ac784c",52],
  "floor-gravel":["Štěrková cesta","sterkova-cesta","#747067",54],
  "floor-amethyst":["Ametystová jeskyně","ametystova-jeskyne","#635078",44],
  "floor-basalt":["Černý čedič","cerny-cadic","#4c5059",44],
  "floor-moss":["Mechové kostky","mechove-kostky","#686b42",42],
  "floor-terracotta":["Terakotové cihly","terakotove-cihly","#99533c",49],
  "floor-steel":["Ocelový plech","ocelovy-plech","#576570",49],
  "floor-concrete":["Betonové panely","betonove-panely","#76756e",49]
};
const editorFloorImages=new Map();

function editorFloorImagesFor(id){
  if(typeof Image==="undefined"||!Object.hasOwn(editorFloorMaterials,id))return [];
  if(!editorFloorImages.has(id)){
    const [,file]=editorFloorMaterials[id];
    editorFloorImages.set(id,["horni-pas","vypln"].map(part=>{
      const image=new Image();
      image.src="/panacek-testeditor/zkusebna/assets/floors/"+file+"-"+part+".webp";
      return image;
    }));
  }
  return (typeof SceneArt!=="undefined"?SceneArt.many(editorFloorImages.get(id)):editorFloorImages.get(id));
}

function editorFloorPattern(ctx,image){
  let patterns=editorTilePatterns.get(image);
  if(!patterns){patterns=new WeakMap();editorTilePatterns.set(image,patterns);}
  if(!patterns.has(ctx))patterns.set(ctx,ctx.createPattern(image,"repeat"));
  return patterns.get(ctx);
}

function editorDrawRepeatFloor(ctx,block){
  if(block.type!=="block"||block.brushStroke||!Object.hasOwn(editorFloorMaterials,block.material))return false;
  const [cap,body]=editorFloorImagesFor(block.material);
  const loaded=[cap,body].every(image=>image?.complete&&image.naturalWidth);
  const [,,fallback,walkLine]=editorFloorMaterials[block.material];
  const scale=editorTextureValue(block,editorTextureControls[2])/100;

  // Sample the wall in map coordinates. Mirroring a slope only changes its outline.
  ctx.save();
  const polygons=editorTerrainOutlines(block);
  editorOutlinePath(ctx,polygons);
  ctx.clip();
  ctx.scale(scale,scale);
  ctx.fillStyle=loaded?editorFloorPattern(ctx,body)||fallback:fallback;
  const radius=block.angle?Math.hypot(block.w,block.h)/2:0;
  const left=radius?block.x+block.w/2-radius:block.x;
  const top=radius?block.y+block.h/2-radius:block.y;
  ctx.fillRect(left/scale-1,top/scale-1,(radius*2||block.w)/scale+2,(radius*2||block.h)/scale+2);
  ctx.restore();
  if(!loaded||block.coverageGeometry||block.terrainSprite)return true;

  // All treads and inclines use the same horizontal texture coordinate at a joint.
  ctx.save();
  editorBlockMaterialFrame(ctx,{...block,flipX:false});
  ctx.scale(scale,scale);
  const w=block.w/scale,h=block.h/scale;
  const phase=block.x/scale;
  const steps=block.shape==="steps";
  const ramp=block.shape==="ramp";
  if(!steps&&!ramp&&editorCornerRadii(block).some(Boolean)){
    const rounded={...block,x:0,y:-walkLine,w,h:h+walkLine,angle:0,flipX:false,flipY:false,
      cornerRadius:(block.cornerRadius||0)/scale,cornerRadii:block.cornerRadii?.map(r=>r/scale)};
    editorOutlinePath(ctx,editorTerrainOutlines(rounded));
  }else{
    ctx.beginPath();
    ctx.rect(0,-walkLine,w,h+walkLine);
  }
  ctx.clip();
  ctx.fillStyle=editorFloorPattern(ctx,cap)||fallback;
  if(block.columnStyle&&editorIsColumn(block)){
    const capBottom=block.columnStyle==="plain"?h:editorColumnParts(block)[0][3]/scale;
    ctx.beginPath();
    ctx.rect(0,-walkLine,w,capBottom+walkLine);
    ctx.clip();
  }
  const terrain=block.shape==="rect"&&block.landform;
  const depth={stepStone:.5,peak:.19,island:.25,ledge:.32,arch:.22}[terrain];
  if(depth){
    ctx.beginPath();
    ctx.rect(0,-walkLine,w,walkLine+h*depth);
    ctx.clip();
  }
  const count=terrain==="terrace"?2:steps?editorStairCount(block.h):1;
  for(let i=0;i<count;i++){
    const index=block.flipX?count-1-i:i;
    const elevation=ramp?(block.flipX?0:h):h*(1-(index+1)/count);
    ctx.save();
    ctx.translate(0,elevation-walkLine);
    if(ramp)ctx.transform(1,(block.flipX?1:-1)*h/w,0,1,0,0);
    ctx.translate(-phase,0);
    ctx.fillRect(phase+w*i/count,0,w/count,cap.naturalHeight);
    ctx.restore();
  }
  ctx.restore();
  return true;
}

// Exact broad-phase for decorative terrain rims. The original polygon
// and hidden-sample tests still decide every visible segment. Oversized
// or invalid boxes use the conservative fallback, never disappear.
function editorTerrainRimIndex(blocks,previous=null){
  if(blocks.length<32)return {blocks,query:()=>blocks};
  const geometry=o=>[o.x,o.y,o.w,o.h,o.angle];
  if(previous?.snapshot&&previous.snapshot.length===blocks.length&&
    blocks.every((o,i)=>{const a=previous.snapshot[i];return a[0]===o&&a[1]===o.x&&a[2]===o.y&&a[3]===o.w&&a[4]===o.h&&a[5]===o.angle;}))return previous;
  const buckets=new Map(),wide=[],snapshot=[],cell=256;
  for(let i=0;i<blocks.length;i++){
    const o=blocks[i];snapshot.push([o,...geometry(o)]);
    const radius=o.angle?Math.hypot(o.w,o.h)/2:0;
    const x=radius?o.x+o.w/2-radius:o.x,endX=x+(radius?radius*2:o.w);
    const a=Math.floor(x/cell),b=Math.floor(endX/cell);
    if(!Number.isFinite(a)||!Number.isFinite(b)||b<a||b-a>64){wide.push(i);continue;}
    for(let n=a;n<=b;n++){let list=buckets.get(n);if(!list)buckets.set(n,list=[]);list.push(i);}
  }
  return {blocks,snapshot,query(left,right){
    const a=Math.floor((left-1)/cell),b=Math.floor((right+1)/cell);
    if(!Number.isFinite(a)||!Number.isFinite(b)||b<a||b-a>128)return blocks;
    const hit=new Set(wide);
    for(let n=a;n<=b;n++)for(const i of buckets.get(n)||[])hit.add(i);
    return [...hit].sort((a,b)=>a-b).map(i=>blocks[i]);
  }};
}

function drawEditorBlockSurface(ctx,block,blocks,snowJoin,time=null) {
  if(block.workshop&&typeof workshopDraw==="function"){workshopDraw(ctx,block,time);return;}
  if(block.terrainSprite&&typeof editorDrawTerrainSprite==="function"&&editorDrawTerrainSprite(ctx,block))return;
  if(!block.brushStroke&&block.surfaceVisual==="coating"&&editorEffectBehaviors.has(block.behavior)){
    if(!block.coverageGeometry&&!block.brushStroke)drawEditorBlockSurface(ctx,{...block,surfaceVisual:"solid",behavior:"solid",material:block.surfaceBaseMaterial||"stone"},blocks);
    if(["ice","snow"].includes(block.behavior))drawEditorSurface(ctx,block,block,snowJoin);else drawEditorEffectCoating(ctx,block);
    return;
  }
  if(editorDrawRoundedHill(ctx,block))return;
  if(editorDrawRepeatFloor(ctx,block)){
    if(block.columnStyle&&editorIsColumn(block))editorColumnFinish(ctx,block);
    return;
  }
  if(block.behavior==="ice"||editorIsSnowSurface(block)){drawEditorSurface(ctx,block,block,snowJoin);drawEditorBrushAccents(ctx,block);return;}
  const materialId=editorRenderMaterial(block);
  const material=editorMaterials[materialId]||editorMaterials.stone;
  const polygons=editorTerrainOutlines(block);
  const points=polygons.flat();
  if(!points.length)return;
  const left=Math.min(...points.map(p=>p[0])),right=Math.max(...points.map(p=>p[0]));
  const top=Math.min(...points.map(p=>p[1])),bottom=Math.max(...points.map(p=>p[1]));
  ctx.save();
  editorOutlinePath(ctx,polygons);ctx.clip();
  ctx.save();
  const worldAligned=(editorWorldMaterialSize.has(materialId)||block.type==="block"&&!block.surfaceHostId&&materialId!=="rust"&&Object.hasOwn(editorAtlasMaterials,materialId))&&
    !block.angle&&!block.flipX&&!block.flipY;
  const bounds=worldAligned?[left,top,right,bottom]:editorBlockMaterialFrame(ctx,block);
  drawEditorBlockMaterial(ctx,block,materialId,material,bounds);
  ctx.restore();
  if(block.assetStyle&&typeof drawEditorPillarArt==="function")drawEditorPillarArt(ctx,block,material);
  if(["boost","slow","conveyor"].includes(block.behavior)) {
    const facility=materialId?.startsWith("waterworks");
    ctx.globalAlpha*=.7;ctx.fillStyle=block.behavior==="slow"?(facility?"#566f57":"#69964b"):"#e5bf74";
    ctx.fillRect(left,top,right-left,6);
    ctx.strokeStyle=facility?"#b5b39a":"#f5e3b2";ctx.lineWidth=2;
    for(let x=left+12;x<right;x+=28){const dir=block.flipX?-1:1;ctx.beginPath();ctx.moveTo(x-dir*4,top+10);ctx.lineTo(x+dir*4,top+15);ctx.lineTo(x-dir*4,top+20);ctx.stroke();}
  }
  ctx.restore();

  if(block.brushStroke){drawEditorBrushAccents(ctx,block);return;}

  // Reject distant terrain before testing individual samples along the rim.
  const neighbors=[];
  for(const other of (blocks.query?blocks.query(left,right):blocks)){
    if(other.id!=null&&other.id===block.id||other===block)continue;
    const radius=other.angle?Math.hypot(other.w,other.h)/2:0;
    const x=radius?other.x+other.w/2-radius:other.x;
    const y=radius?other.y+other.h/2-radius:other.y;
    const endX=x+(radius?radius*2:other.w),endY=y+(radius?radius*2:other.h);
    if(x>right+1||endX<left-1||y>bottom+1||endY<top-1)continue;
    neighbors.push({x,y,endX,endY,polygons:editorBlockPolygons(other)});
  }
  ctx.strokeStyle=material.light;
  ctx.lineWidth=materialId==="snow"?4:materialId==="moss"?3:2;
  ctx.lineCap="butt";
  for(const polygon of polygons)for(let i=0;i<polygon.length;i++) {
    const a=polygon[i],b=polygon[(i+1)%polygon.length];
    if(b[0]<=a[0]+.01)continue;
    const dx=b[0]-a[0],dy=b[1]-a[1],distance=Math.hypot(dx,dy);
    const nx=dy/distance,ny=-dx/distance;
    const segments=Math.max(1,Math.ceil(distance/5));
    let exposedStart=-1;
    for(let j=0;j<=segments;j++) {
      const mid=(j+.5)/segments;
      const sample={x:a[0]+dx*mid+nx*.8,y:a[1]+dy*mid+ny*.8};
      const hidden=j===segments||neighbors.some(other=>sample.x>=other.x&&sample.x<=other.endX&&
        sample.y>=other.y&&sample.y<=other.endY&&other.polygons.some(outline=>insidePolygon(sample,outline)))||
        polygons.some(other=>other!==polygon&&insidePolygon(sample,other));
      if(!hidden){
        if(exposedStart<0)exposedStart=j;
      }else if(exposedStart>=0){
        ctx.beginPath();
        ctx.moveTo(a[0]+dx*exposedStart/segments,a[1]+dy*exposedStart/segments);
        ctx.lineTo(a[0]+dx*j/segments,a[1]+dy*j/segments);ctx.stroke();
        exposedStart=-1;
      }
    }
  }
}

function drawEditorBlockMaterial(ctx,block,materialId,material,[left,top,right,bottom]){
  if(materialId==="grass"||materialId==="shrub"){
    const gradient=ctx.createLinearGradient(0,top,0,bottom);
    gradient.addColorStop(0,material.light);gradient.addColorStop(.52,material.base);gradient.addColorStop(1,material.line);
    ctx.fillStyle=gradient;ctx.fillRect(left,top,right-left,bottom-top);
    return;
  }
  if(editorPaintMaterial(ctx,block,editorAtlasMaterial(block),[left,top,right,bottom]))return;
  ctx.fillStyle=material.base;ctx.fillRect(left,top,right-left,bottom-top);
  ctx.strokeStyle=material.line;ctx.lineWidth=1;
  const facility=materialId?.startsWith("waterworks");
  const wooden=["wood","waterworksWood"].includes(materialId);
  const steel=["metal","waterworksSteel"].includes(materialId);
  const row=facility?(steel?42:wooden?16:31):wooden?20:steel?40:20;
  for(let y=Math.floor(top/row)*row;y<=bottom;y+=row) {
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
    if(wooden) {
      ctx.strokeStyle=material.light+"35";
      ctx.beginPath();ctx.moveTo(left,y+4);ctx.lineTo(right,y+4);ctx.stroke();ctx.strokeStyle=material.line;
    }
    const size=facility?(steel?116:wooden?42:67):steel?80:40;
    const offset=(Math.round(y/row)%2)*size/2;
    for(let x=Math.floor((left-offset)/size)*size+offset;x<right;x+=size) {
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+row);ctx.stroke();
      if(steel) {
        ctx.fillStyle=facility?"#667d7b":material.light;ctx.beginPath();ctx.arc(x+5,y+5,1.3,0,Math.PI*2);ctx.fill();
      }
      if(materialId==="crystal") {
        ctx.strokeStyle=material.light+"55";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+20,y+row);ctx.stroke();ctx.strokeStyle=material.line;
      }
    }
  }
}

function insidePolygon(point,polygon) {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const a=polygon[i],b=polygon[j];
    if((a[1]>point.y)!==(b[1]>point.y)&&point.x<(b[0]-a[0])*(point.y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}

function drawEditorSnowEdge(ctx,a,b,depth){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  const inwardX=-dy/length,inwardY=dx/length;
  // A bright compact lip follows the walking edge; its lower edge fades into the snow.
  ctx.beginPath();
  ctx.moveTo(...a);ctx.lineTo(...b);
  ctx.lineTo(b[0]+inwardX*depth,b[1]+inwardY*depth);
  ctx.lineTo(a[0]+inwardX*depth,a[1]+inwardY*depth);
  ctx.closePath();
  const lip=ctx.createLinearGradient(a[0],a[1],a[0]+inwardX*depth,a[1]+inwardY*depth);
  lip.addColorStop(0,"#fcfdff");
  lip.addColorStop(.42,"#edf7fff0");
  lip.addColorStop(1,"#e6f4ff00");
  ctx.fillStyle=lip;ctx.fill();
  // Small highlights stay within the exposed snow edge and its original clip.
  const radius=Math.min(1.7,depth*.23);
  for(let d=2;d<length;d+=4.5){
    const t=d/length,r=radius*(.75+.25*Math.sin((a[0]+dx*t)*.81));
    ctx.beginPath();ctx.fillStyle="#ffffffdd";
    ctx.arc(a[0]+dx*t+inwardX*r,a[1]+dy*t+inwardY*r,r,0,Math.PI*2);ctx.fill();
  }
}

function drawEditorSurface(ctx,block,anchor=block,snowJoin) {
  if(block.coverageGeometry){
    ctx.save();
    editorOutlinePath(ctx,editorBlockPolygons({...block,coverageGeometry:null,shape:"rect",flipX:false,flipY:false}));ctx.clip();
    const host=block.coverageGeometry;
    if(editorCornerRadii(host).some(Boolean)){editorOutlinePath(ctx,editorTerrainOutlines(host));ctx.clip();}
    drawEditorSurface(ctx,{...block,...host,cornerRadius:block.cornerRadius,cornerMode:block.cornerMode,cornerRadii:block.cornerRadii,coverageGeometry:null},anchor,snowJoin);ctx.restore();return;
  }
  const facility=block.theme==='waterworks';
  const ice=block.behavior==='ice',polygons=editorTerrainOutlines(block);
  if(!polygons.length)return;
  ctx.save();editorOutlinePath(ctx,polygons);ctx.clip();
  if(block.surfaceVisual==="coating"&&!block.brushStroke)clipEditorCoating(ctx,block);
  ctx.save();
  let frame;
  if(snowJoin){
    const bounds=editorObjectBounds(block),{x,y}=snowJoin.origin;
    ctx.translate(x,y);
    frame=[bounds.x-x,bounds.y-y,bounds.x+bounds.w-x,bounds.y+bounds.h-y];
  }else frame=editorBlockMaterialFrame(ctx,block,anchor);
  const [left,top,right,bottom]=frame;
  const gradient=ctx.createLinearGradient(0,snowJoin?.top??top,0,snowJoin?.bottom??bottom);
  gradient.addColorStop(0,facility?(ice?'#659ba2':'#a8b7b7'):ice?'#8bd9ed':'#eef5fc');
  gradient.addColorStop(1,facility?(ice?'#345761':'#586b71'):ice?'#8bd9ed':'#eef5fc');
  ctx.fillStyle=gradient;ctx.fillRect(left,top,right-left,bottom-top);
  const textured=editorPaintMaterial(ctx,block,block.surfaceVisual==="coating"?(ice?"ice":"snow"):editorAtlasMaterial(block),[left,top,right,bottom]);
  if(!textured&&ice){
    ctx.strokeStyle=facility?'#c8ebed58':'#e7fcff99';ctx.lineWidth=2;
    for(let x=Math.floor(left/70)*70;x<right;x+=70){ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x+20,top+(bottom-top)*.5);ctx.lineTo(x+13,bottom);ctx.stroke();
      ctx.beginPath();ctx.moveTo(x+19,top+(bottom-top)*.5);ctx.lineTo(x+40,top+(bottom-top)*.27);ctx.stroke();}
    ctx.strokeStyle=facility?'#c8ebed40':'#f1ffff88';ctx.lineWidth=3;
    for(let y=top+12;y<bottom;y+=27){ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y-16);ctx.stroke();}
  }else if(!textured){
    for(let y=Math.floor(top/12)*12;y<bottom;y+=12)for(let x=Math.floor(left/15)*15;x<right;x+=15){
      const shift=((Math.round(y/12)%2)+2)%2*7;ctx.fillStyle=(Math.round(x/15+y/12)%3)?(facility?'#e1ebeb65':'#ffffffaa'):(facility?'#576d7455':'#8fa6c255');ctx.beginPath();ctx.arc(x+shift,y+3,1.1+(Math.abs(Math.round(x+y))%3)*.35,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
  if(block.brushStroke){ctx.restore();return;}
  for(const polygon of polygons)for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length];if(b[0]<=a[0])continue;
    if(ice){
      ctx.strokeStyle=facility?'#c8e4e6':'#e7ffff';ctx.lineWidth=3;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
    }else{
      const depth=block.surfaceVisual==="coating"?Math.min(11,Number(block.coatingThickness)||6):Math.min(14,block.h*.25);
      for(const [from,to] of editorExposedSnowSpans(a,b,snowJoin?.neighbors||[]))drawEditorSnowEdge(ctx,from,to,depth);
    }
  }
  ctx.restore();
}

function clipEditorCoating(ctx,block){
  const radii=editorCornerRadii(block);
  const frame=block.coverageGeometry||block;
  const polygons=editorCoatingPolygons(block).map(polygon=>{
    if(!Array.isArray(block.cornerRadii)){
      const radius=editorCornerRadius(block.cornerRadius),mode=editorCornerMode(block.cornerMode);
      if(mode==="all")return editorRoundPolygon(polygon,radius);
      const local=polygon.map(([x,y])=>editorLocalPoint(frame,{x,y}));
      const middle=(Math.min(...local.map(p=>p.y))+Math.max(...local.map(p=>p.y)))/2;
      return editorRoundPolygon(polygon,radius,(_x,_y,i)=>
        (mode==="top")===(polygon.length===4&&!block.coverageGeometry?i<2:local[i].y<=middle));
    }
    const local=polygon.map(([x,y])=>editorLocalPoint({...frame,flipX:false,flipY:false},{x,y}));
    const xs=local.map(p=>p.x),ys=local.map(p=>p.y);
    const middleX=(Math.min(...xs)+Math.max(...xs))/2;
    const middleY=(Math.min(...ys)+Math.max(...ys))/2;
    return editorRoundPolygon(polygon,(_x,_y,i)=>{
      const inFrame=editorCornerIndex(local[i].x>=middleX,local[i].y>middleY);
      return radii[editorCornerSlot(frame,editorVisibleCorner(frame,inFrame))];
    });
  });
  editorOutlinePath(ctx,polygons);ctx.clip();
  const host=block.coverageGeometry;
  if(host&&editorCornerRadii(host).some(Boolean)){editorOutlinePath(ctx,editorTerrainOutlines(host));ctx.clip();}
}
function drawEditorEffectCoating(ctx,block){
  ctx.save();clipEditorCoating(ctx,block);
  for(const band of editorCoatingPolygons(block)){
    ctx.fillStyle=block.behavior==="slow"?"#78a363":"#b59b61";
    ctx.beginPath();ctx.moveTo(...band[0]);for(const p of band.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();
    const [a,b]=band,angle=Math.atan2(b[1]-a[1],b[0]-a[0]),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    ctx.save();ctx.translate(...a);ctx.rotate(angle);ctx.strokeStyle="#fff0c1";ctx.lineWidth=1.5;
    for(let x=10;x<length;x+=24){const dir=block.flipX?-1:1;ctx.beginPath();ctx.moveTo(x-dir*3,1);ctx.lineTo(x+dir*3,Math.max(3,block.coatingThickness*.5));ctx.lineTo(x-dir*3,block.coatingThickness-1);ctx.stroke();}ctx.restore();
  }
  ctx.restore();
}

function editorClipPolygon(subject,clip){
  let result=subject;
  for(let i=0;i<clip.length;i++){
    const a=clip[i],b=clip[(i+1)%clip.length],side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    const input=result;result=[];if(!input.length)break;
    for(let j=0;j<input.length;j++){
      const p=input[j],q=input[(j+1)%input.length],sp=side(p),sq=side(q),insideP=sp>=-.001,insideQ=sq>=-.001;
      if(insideP)result.push(p);
      if(insideP!==insideQ){const t=sp/(sp-sq);result.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
    }
  }
  return result;
}