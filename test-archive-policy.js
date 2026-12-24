"use strict";
// Test editor only: catalogue archives remain in source for old data, never for new QA.
function testArchiveCatalog(item,role=editorPaletteRole(item).role){
  const legacyMotion=item.id.startsWith("portal-")||["rivetedBridge","armoredLift","treadDeck"].includes(item.id);
  if(role===editorPaletteSections[0])return !(item.artProp||item.terrainSprite||item.material?.startsWith("floor-")||["iceCoating","snowCoating"].includes(item.id));
  if(role===editorPaletteSections[1])return legacyMotion;
  if(role===editorPaletteSections[2])return item.id==="battery";
  if(role===editorPaletteSections[3])return editorArchivedControl(item)||!item.caseArt;
  if(role===editorPaletteSections[4])return editorArchivedControl(item)||item.type==="airDuct"||["beamSource","beamSensor","mirror","magnet","fan","air-winter-fan","winch","metalWeight","ropeEye","bell","listener","seed","planter","aqua-freezer","aqua-waterWheel"].includes(item.id)||aquaOld.includes(item.id)||powerIds.includes(item.id)||!hoistArt.has(item.id)&&!item.controlArt&&["gate","keyGate","shadowGate","lever","button","switch","timedButton","massScale","dual","shadowSwitch"].includes(item.type);
  if(role===editorPaletteSections[5])return editorArchivedLamp(item);
  return false;
}
function testActiveTerrainSkin(id){
  const item=editorCatalog.find(x=>x.terrainSprite===id);
  return Boolean(item&&!testArchiveCatalog(item));
}
function testArchiveObject(o){
  if(!o)return "neplatný prvek";
  if(o.studioLook){
    // Validate the displayed skin rather than the hidden behavior template.
    const item=editorCatalog.find(x=>x.id===o.studioLook);
    if(!item||testArchiveCatalog(item)||typeof studioIsHidden==="function"&&studioIsHidden(item))return "archivní vzhled ze Studia";
    if(o.studioLookMaterial){
      const linked=editorCatalog.find(x=>x.id===o.studioLookMaterial&&x.type==="block");
      if(!linked||testArchiveCatalog(linked)||typeof studioIsHidden==="function"&&studioIsHidden(linked))return "archivní materiál ze Studia";
    }
    return null;
  }
  if(o.studioArt)return typeof editorStudioArtValid==="function"&&editorStudioArtValid(o.studioArt)?null:"neplatná reference Asset Studia";
  if(o.propArtwork==="original"||o.controlSkin==="classic"||o.ropeLegacy===true)return "původní vzhled";
  if(o.type==="lamp"){
    const lamp=editorLampCatalog.find(entry=>entry.id===o.lampStyle);
    return !lamp||editorArchivedLamp(lamp)?"archivní svítidlo":null;
  }
  if(o.terrainSkin&&!testActiveTerrainSkin(o.terrainSkin))return "archivní pohybový vzhled";
  if(o.workshop)return null; // original custom drawing, not catalogue artwork
  if(o.type==="block"){
    if(o.caseArt)return null;
    if(o.terrainSprite){
      const art=editorCatalog.find(x=>x.terrainSprite===o.terrainSprite);
      return !art||testArchiveCatalog(art)?"archivní obrázkový prvek":null;
    }
    if(o.surfaceVisual==="coating")return o.surfaceBaseMaterial&&o.surfaceBaseMaterial!=="auto"&&!Object.hasOwn(editorFloorMaterials,o.surfaceBaseMaterial)?"archivní podklad":null;
    return Object.hasOwn(editorFloorMaterials,o.material)||o.brushStroke?null:"archivní materiál terénu";
  }
  if(o.type==="tree"&&testArchiveCatalog(editorCatalog.find(x=>x.id===editorTreeKind(o).id)||editorTreeKind(o)))return "archivní strom";
  if(o.type==="battery"&&!editorPaintedBattery(o.toolArt))return "archivní baterie";
  if(o.controlArt&&!o.controlSkin&&(Object.hasOwn(editorPaintedControlKinds,o.controlArt)||Object.hasOwn(editorPaintedElectricKinds,o.controlArt)))return "archivní ovladač";
  if(motionTypes.has(o.type)&&!o.doorArt&&!o.terrainSkin&&!o.motionArt&&!ropeArtKey(o))return "původní pohybový vzhled";
  if(hasIllustration(o)&&!o.toolArt&&!o.rewardKind&&!o.caseArt&&!o.doorArt)return "původní kresba";
  // Case artwork is rendered before generic assetStyle; older normalized chests can carry a stale style.
  const variant=editorCatalog.find(x=>o.caseArt&&x.type===o.type&&x.caseArt===o.caseArt)||
    editorCatalog.find(x=>o.assetStyle&&x.type===o.type&&x.assetStyle===o.assetStyle)||
    editorCatalog.find(x=>o.controlArt&&x.controlArt===o.controlArt&&x.controlSkin===o.controlSkin)||
    editorCatalog.find(x=>o.caseArt&&x.caseArt===o.caseArt)||editorCatalog.find(x=>o.doorArt&&x.doorArt===o.doorArt);
  if(variant&&testArchiveCatalog(variant))return "archivní objekt";
  const same=editorCatalog.filter(x=>x.type===o.type);
  if(same.length&&same.every(x=>testArchiveCatalog(x)))return "archivní typ";
  if(!variant&&same.some(x=>testArchiveCatalog(x))&&same.some(x=>!testArchiveCatalog(x))&&!o.motionArt&&!o.terrainSkin&&!o.toolArt&&same.some(x=>x.id===o.type&&testArchiveCatalog(x)))return "archivní varianta";
  return null;
}
function testFreshLevel(){const l=editorNewLevel();for(const b of l.blocks)b.material="floor-meadow";return l;}
function testArchiveIssues(level){
  const result=[];
  if(!editorBackgrounds.some(bg=>bg.id===level.setting&&!bg.archived))result.push("Pozadí: "+(level.setting||"původní"));
  if(!editorSeasonalGoal(level.goal?.goalStyle))result.push("Cíl: "+(level.goal?.goalStyle||"původní"));
  if(level.defaultMaterial&&level.defaultMaterial!=="natural"&&!Object.hasOwn(editorFloorMaterials,level.defaultMaterial))result.push("Výchozí materiál: "+level.defaultMaterial);
  for(const o of [...(level.blocks||[]),...(level.objects||[])]){
    const why=testArchiveObject(o);
    if(why)result.push((o.name||o.id||o.type)+" ("+why+")");
  }
  return result;
}


function testAssertActiveLevel(level){
  const issues=testArchiveIssues(level);
  if(issues.length)throw Object.assign(new Error("Test nelze spustit: "+issues.length+" archivních položek. "+issues.slice(0,8).join("; ")+". Data zůstala zachována."),{code:"LEVEL_UNSUPPORTED"});
}
