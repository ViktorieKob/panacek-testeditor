"use strict";

(() => {
  const preference = "stiny-game-language";
  function preferredLanguage() {
    try { return localStorage.getItem(preference) === "en" ? "en" : "cs"; }
    catch { return "cs"; }
  }

  const language = preferredLanguage();
  globalThis.gameLanguage = language;
  document.documentElement.lang = language;
  if (language === "en") {
    document.title = gameEnglish.get(document.title) ?? document.title;
    document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute("content", document.title);
  }

  const patterns = [
    [/^Záložní kopie (\d+)$/, (_, number) => "Backup copy " + number],
    [/^Svět (\d+)$/, (_, world) => "World " + world],
    [/^Level (\d+) – zamčeno$/, (_, level) => "Level " + level + " – locked"],
    [/^(\d+) ze 3 hvězd$/, (_, stars) => stars + " of 3 stars"],
    [/^Dech (\d+) s$/, (_, seconds) => "Breath " + seconds + " s"],
    [/^(\d+) ks$/, (_, count) => count + " left"],
    [/^(.+) · uložený checkpoint$/, (_, name) => translate(name) + " · checkpoint saved"],
    [/^(.+) · dokončeno$/, (_, name) => translate(name) + " · completed"],
    [/^Barva · (.+)$/, (_, item) => "Color · " + translate(item)],
    [/^Detail · (.+)$/, (_, item) => "Accent · " + translate(item)],
    [/^Sebráno: (.+)$/, (_, item) => "Picked up: " + translate(item)],
    [/^Rozbito: (.+)$/, (_, item) => "Broken: " + translate(item)],
    [/^Pokáceno: (.+)$/, (_, item) => "Felled: " + translate(item)],
    [/^Použij nástroj: (.+)\.$/, (_, item) => "Use a tool: " + translate(item) + "."],
    [/^Potřebuješ (sirky|zapalovač)(?: nebo (sirky|zapalovač))?\.$/, (_, first, second) =>
      "You need " + (first === "sirky" ? "matches" : "a lighter") +
      (second ? second === "sirky" ? " or matches" : " or a lighter" : "") + "."],
    [/^První konec zapojen \((\d+) px\)\. Dones druhý konec ke vstupu stroje\.$/,
      (_, length) => "First end connected (" + length + " px). Bring the other end to the machine inlet."],
    [/^Kabel nedosáhl \(([^)]+)\)\. Vrátil se do inventáře\.$/,
      (_, length) => "The cable couldn't reach (" + length + "). It returned to your inventory."],
    [/^Stín tě teď následuje se zpožděním ([\d.]+) s\. Q přepne ovládání\.$/,
      (_, seconds) => "Shadow is now following you with a " + seconds + "-second delay. Press Q to switch."],
    [/^Stín teď opakuje tvůj pohyb se zpožděním ([\d.]+) s\.$/,
      (_, seconds) => "Shadow is now copying your movements with a " + seconds + "-second delay."],
    [/^Cíl je zatím zamčený\. Chybí (\d+) povinných předmětů: (.+)$/,
      (_, count, names) => "The exit is locked. Required items missing (" + count + "): " + names],
    [/^(.+) · zásah (\d+ \/ \d+)$/, (_, name, hits) => translate(name) + " · hit " + hits],
    [/^(.+) (zapnuto|vypnuto)\.$/, (_, name, on) => translate(name) + (on === "zapnuto" ? " switched on." : " switched off.")],
    [/^(.+) zneškodněn\.$/, (_, enemy) => translate(enemy) + " defeated."],
    [/^(.+) může ovládat jen (Stín|Panáček)\.( Přepni postavu \(⇄ \/ Q\)\.)?$/,
      (_, name, actor, hint) => "Only " + translate(actor) + " can operate " + translate(name) + "." +
        (hint ? " " + translate(hint.trim()) : "")],
    [/^Propojit herní profil s účtem (.+)\?$/, (_, email) => "Link your game profile to " + email + "?"],
    [/^Stín: (.+)$/, (_, msg) => "Shadow: " + translate(msg)],
    [/^Přepnuto na větev (.+?)\.?$/, (_, branch) => "Switched to branch " + branch + "."],
    [/^Popálení lávou · (.+)$/, (_, detail) => "Lava burn · " + detail]
  ];

  function translate(value) {
    if (language !== "en" || typeof value !== "string" || !value) return value;
    const trimmed = value.trim();
    if (!trimmed) return value;
    const spacing = translated => value.replace(trimmed, () => translated);
    const exact = trainingEnglish.get(trimmed) ?? gameEnglish.get(trimmed);
    if (exact) return spacing(exact);
    for (const [pattern, render] of patterns) {
      const match = pattern.exec(trimmed);
      if (match) return spacing(render(...match));
    }
    const parts = trimmed.split(" · ");
    return parts.length > 1 ? spacing(parts.map(part => translate(part)).join(" · ")) : value;
  }
  globalThis.gameText = translate;

  const attributes = ["aria-label", "alt", "placeholder", "title", "label"];
  function translateAttribute(element, attribute) {
    const value = element.getAttribute(attribute);
    const result = translate(value);
    if (result !== value) element.setAttribute(attribute, result);
  }

  function translateNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.parentElement?.closest("script,style,textarea,[contenteditable],[data-user-text]")) return;
      const result = translate(node.data);
      if (result !== node.data) node.data = result;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    for (const attribute of attributes) if (node.hasAttribute(attribute)) translateAttribute(node, attribute);
    for (const child of node.childNodes) translateNode(child);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const controls = document.querySelector("[data-game-language]");
    for (const button of controls.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.language === language));
      button.onclick = () => {
        if (button.dataset.language === language) return;
        try { localStorage.setItem(preference, button.dataset.language); }
        catch { return; }
        location.reload();
      };
    }
    if (language !== "en") return;
    translateNode(document.body);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "attributes") translateAttribute(record.target, record.attributeName);
        else if (record.type === "characterData") translateNode(record.target);
        else for (const child of record.addedNodes) translateNode(child);
      }
    }).observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:attributes});
  });
})();
