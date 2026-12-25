"use strict";

const gameControlGuide = [
  ["Pohyb a průzkum",[
    ["left","Doleva",["←"],"Pohyb doleva. Na zavěšeném laně pomáhá rozhoupat postavu."],
    ["right","Doprava",["→"],"Pohyb doprava. Na zavěšeném laně pomáhá rozhoupat postavu."],
    ["up","Skok a lezení nahoru",["↑","Mezerník"],"Krátký stisk je nižší skok, podržení vyšší. Šipka nahoru také leze po žebříku nebo laně a plave k hladině."],
    ["down","Skrčit se a lézt dolů",["↓"],"Podrž pro skrčení a pohyb v nízkém průchodu. Na žebříku a laně sestupuješ, ve vodě se ponoříš."],
    ["slide","Skluz",["Shift"],"Na zemi spustí skluz. Na šikmém laně zahájí nebo zabrzdí sjezd, na rozhoupaném laně tě odrazí."],
    ["climb","Chytit nebo pustit lano",["W"],"Chytíš nebo pustíš lano. Do stran ručkuješ, nahoru se vytáhneš. Lano z batohu uvážeš přes Použít u obou kotev. Při houpání při puštění pokračuješ ve směru výkyvu."],
    ["overview","Celý level",["M"],"Přepíná mezi přehledem celé mapy a hraním."]
  ]],
  ["Postavy, předměty a ovladače",[
    ["switch","Přepnout postavu",["Q"],"Přepne mezi Panáčkem a Stínem v levelech, které umožňují ovládat obě postavy."],
    ["anchor","Nechat Stín na místě",["T"],"Když Stín stojí na zemi a následuje tě, můžeš ho nechat čekat třeba na podlahovém spínači."],
    ["recall","Přivolat Stín",["T"],"Zruší ukotvení. Stín tě začne zase následovat."],
    ["use","Použít předmět nebo ovladač",["E"],"Ruka označuje Použít. Když se přiblížíš k ovladači, zámku nebo rozbitnému bloku, ikona ukáže, co tlačítko v tu chvíli udělá."],
    ["dropHose","Položit hadici",["R"],"Položí drženou trysku na místo, kde stojíš. Pokud voda teče, tryska může dál stříkat."],
    ["throw","Hodit kamínkem",["F"],"Hodí sebraný kamínek směrem, kterým se postava dívá."],
    ["wand","Mávnout kouzelnou hůlkou",["S"],"Po sebrání hůlky odhalí v dosahu předměty skryté kouzlem."],
    ["gear","Pomůcky",[],"Otevře přehled použitelných předmětů, které máš u sebe."],
    ["collectibles","Sběratelské předměty",[],"Ukáže hvězdy a další odměny sebrané v tomto levelu."]
  ]],
  ["Menu hry",[
    ["pause","Nabídka hry",["Esc"],"Zastaví hru a otevře možnosti pro pokračování, návrat k checkpointu, restart nebo návrat na mapu. Pokud se místní a cloudový checkpoint liší, vyber kopii při otevření levelu. Druhou místní kopii najdeš v nabídce Místní zálohy checkpointu; její obnova nemění účet."]
  ]]
];

function setupGameControlGuide(){
  const shell=document.getElementById("shell");
  const guide=document.getElementById("control-guide");
  const close=guide.querySelector("[data-guide-close]");
  const content=guide.querySelector(".control-guide-content");
  const play=document.getElementById("play");
  let opener,background;

  function iconSource(action){
    if(action==="overview")return play.querySelector("#level-overview");
    if(action==="pause")return play.querySelector("#pause-button");
    if(action==="gear"||action==="collectibles")return play.querySelector('[data-pocket="'+action+'"]');
    return play.querySelector('[data-key="'+(action==="recall"?"anchor":action)+'"]');
  }

  for(const [category,entries] of gameControlGuide){
    const block=document.createElement("div");
    const title=document.createElement("h3");title.textContent=category;
    const list=document.createElement("ul");
    for(const [action,label,keys,description] of entries){
      const row=document.createElement("li"), icon=document.createElement("span");
      icon.className="control-guide-icon";icon.setAttribute("aria-hidden","true");
      const source=iconSource(action);
      const artwork=gameControlArt.glyph(action==="recall"?"anchor":action,action==="recall");
      const svg=source?.querySelector("svg")?.cloneNode(true);
      if(artwork)icon.innerHTML=artwork;
      else if(svg)icon.append(svg);
      else icon.textContent=action==="overview"?"⛶":source?.textContent.trim()??"";
      const copy=document.createElement("div");
      const name=document.createElement("strong");name.textContent=label;
      const explanation=document.createElement("p");explanation.textContent=description;
      copy.append(name,explanation);
      const input=document.createElement("span");input.className="control-guide-keys";
      if(keys.length)for(const key of keys){
        const badge=document.createElement("kbd");badge.textContent=key;input.append(badge);
      }
      else input.textContent="Kliknutí / klepnutí";
      row.append(icon,copy,input);
      list.append(row);
    }
    block.append(title,list);
    content.append(block);
  }

  function dismiss(){
    guide.hidden=true;
    background.inert=false;
    opener.focus({preventScroll:true});
  }
  for(const button of shell.querySelectorAll("[data-open-control-guide]"))button.onclick=()=>{
    opener=button;
    background=button.closest("dialog,section");
    background.inert=true;
    guide.hidden=false;
    content.scrollTop=0;
    content.tabIndex=0;
    close.focus({preventScroll:true});
  };
  close.onclick=dismiss;
  guide.addEventListener("pointerdown",event=>{if(event.target===guide)dismiss();});
  window.addEventListener("keydown",event=>{
    if(guide.hidden)return;
    if(event.key==="Escape"){
      event.preventDefault();
      event.stopImmediatePropagation();
      dismiss();
    }else if(event.key==="Tab"){
      event.preventDefault();
      (document.activeElement===close?content:close).focus({preventScroll:true});
    }else event.stopImmediatePropagation();
  },true);
}
setupGameControlGuide();
