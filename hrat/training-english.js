"use strict";

const trainingEnglish = new Map(
[
  [
    "Výcvik",
    "Training"
  ],
  [
    "Výcvik ovládání",
    "Controls training"
  ],
  [
    "Výcvik Panáčka a Stínu",
    "Little Guy and Shadow Training"
  ],
  [
    "Výcvik začíná pohybem. V ostré hře sleduj pokyn a zvýrazněné tlačítko.",
    "Training starts with movement. Follow the prompts and highlighted controls as you play."
  ],
  [
    "Kliknutí",
    "Click"
  ],
  [
    "↑ / mezerník",
    "↑ / Space"
  ],
  [
    "Doprava",
    "Move right"
  ],
  [
    "Podrž pohyb doprava a dojdi k praporkům.",
    "Hold Right and walk to the flags."
  ],
  [
    "Doleva",
    "Move left"
  ],
  [
    "Teď se kousek vrať doleva.",
    "Walk back a short way to the left."
  ],
  [
    "Před schodem",
    "Approach the step"
  ],
  [
    "Dojdi ke dřevěnému schodu.",
    "Walk up to the wooden step."
  ],
  [
    "Skok",
    "Jump"
  ],
  [
    "Podrž doprava a skoč přes dřevěný schod. Delší podržení znamená vyšší skok.",
    "Hold Right and jump over the wooden step. Hold Jump longer to go higher."
  ],
  [
    "K nízkému průchodu",
    "Approach the low passage"
  ],
  [
    "Dojdi k nízkému kamennému průchodu.",
    "Walk up to the low stone passage."
  ],
  [
    "Přikrčení",
    "Crouch"
  ],
  [
    "Drž současně Dolů a Doprava. Jakmile projdeš pod kamenným stropem, můžeš tlačítka pustit.",
    "Hold Down and Right together. Release them once you're through the passage."
  ],
  [
    "Skluz",
    "Slide"
  ],
  [
    "Pusť Dolů a stiskni skluz. Panáček se krátce sveze ve směru, kterým se dívá.",
    "Release Down and press Slide. Little Guy slides briefly in the direction he's facing."
  ],
  [
    "K lanu",
    "Approach the rope"
  ],
  [
    "Dojdi pod zavěšené lano.",
    "Walk underneath the hanging rope."
  ],
  [
    "Uchopení lana",
    "Grab the rope"
  ],
  [
    "Pusť pohyb a chyť se zavěšeného lana.",
    "Stop moving and grab the hanging rope."
  ],
  [
    "Výstup po laně",
    "Climb up"
  ],
  [
    "Podrž Nahoru a vyšplhej o kus výš.",
    "Hold Up to climb a little higher."
  ],
  [
    "Sestup po laně",
    "Climb down"
  ],
  [
    "Podrž Dolů a sjeď po laně níž.",
    "Hold Down to climb a little lower."
  ],
  [
    "Puštění lana",
    "Release the rope"
  ],
  [
    "Stiskni stejné tlačítko a pusť se.",
    "Press the same button to let go."
  ],
  [
    "K páce",
    "Approach the lever"
  ],
  [
    "Dojdi k měděné páce a zastav.",
    "Walk to the copper lever and stop."
  ],
  [
    "Přepnutí na Stín",
    "Switch to Shadow"
  ],
  [
    "Páku může použít pouze Stín. Přepni se na něj.",
    "Only Shadow can use this lever. Switch to Shadow."
  ],
  [
    "Použití páky",
    "Use the lever"
  ],
  [
    "Přistup ke měděné páce, pokud na ni ještě nedosáhneš, a použij ji jako Stín. Kamera ti ukáže otevřenou bránu.",
    "Move closer if needed and use the copper lever as Shadow. The camera will show the gate opening."
  ],
  [
    "Zpátky na Panáčka",
    "Switch back to Little Guy"
  ],
  [
    "Přepni zpět na Panáčka.",
    "Switch back to Little Guy."
  ],
  [
    "Nechat Stín na místě",
    "Leave Shadow in place"
  ],
  [
    "Nech Stín stát na místě. Hodí se to, když má držet podlahový spínač.",
    "Leave Shadow where he is. This is handy when he needs to hold down a floor switch."
  ],
  [
    "Přivolat Stín",
    "Call Shadow back"
  ],
  [
    "Použij stejné tlačítko znovu, aby tě Stín zase následoval.",
    "Press the same button again to have Shadow follow you."
  ],
  [
    "Hadice a kohoutek",
    "Hose and tap"
  ],
  [
    "Projdi otevřenou bránou doprava, až najdeš hadici.",
    "Go right through the open gate until you find the hose."
  ],
  [
    "Připojení hadice",
    "Connect the hose"
  ],
  [
    "Dojdi ke kohoutku a připoj k němu sebranou hadici.",
    "Walk to the tap and attach the hose you picked up."
  ],
  [
    "Otevření vody",
    "Turn on the water"
  ],
  [
    "U kohoutku stiskni Použít ještě jednou. Spustíš proud z trysky.",
    "Press Use at the tap again to start the spray."
  ],
  [
    "Položení hadice",
    "Drop the hose"
  ],
  [
    "Polož trysku. Připojenou hadici můžeš později zase zvednout.",
    "Put the nozzle down. You can pick up the connected hose again later."
  ],
  [
    "Sebrání kamínku",
    "Pick up a stone"
  ],
  [
    "Dojdi ke kamínku u dřevěného terče.",
    "Walk to the stone by the wooden target."
  ],
  [
    "Hod kamínkem",
    "Throw the stone"
  ],
  [
    "Otoč se doprava a hoď kamínkem na dřevěný terč.",
    "Face right and throw the stone at the wooden target."
  ],
  [
    "Sebrání hvězdy",
    "Collect the star"
  ],
  [
    "Seber hvězdu, která vypadla z terče.",
    "Pick up the star that dropped from the target."
  ],
  [
    "Sebrání hůlky",
    "Pick up the wand"
  ],
  [
    "Dojdi k hůlce a seber ji.",
    "Walk up to the wand and pick it up."
  ],
  [
    "Kouzelná hůlka",
    "Magic wand"
  ],
  [
    "Mávni hůlkou. Ukáže odměnu ukrytou před tebou.",
    "Wave the wand to reveal the hidden reward."
  ],
  [
    "Odhalená odměna",
    "Revealed reward"
  ],
  [
    "Dojdi k odhalené minci a seber ji.",
    "Walk to the revealed coin and collect it."
  ],
  [
    "Kontrolní bod",
    "Checkpoint"
  ],
  [
    "Dojdi k lucerně. Kontrolní bod uloží místo návratu.",
    "Walk to the lantern. The checkpoint saves where you return."
  ],
  [
    "Inventář pomůcek",
    "Gear inventory"
  ],
  [
    "Otevři Pomůcky. Uvidíš vybavení, které máš u sebe.",
    "Open Gear to see the equipment you're carrying."
  ],
  [
    "Sběratelské předměty",
    "Collectibles"
  ],
  [
    "Otevři přehled odměn a najdi sebranou hvězdu.",
    "Open Collectibles and find the star you picked up."
  ],
  [
    "Přehled mapy",
    "Level overview"
  ],
  [
    "Otevři Celý level a prohlédni si trasu.",
    "Open Full level to see the route."
  ],
  [
    "Návrat k postavě",
    "Back to your character"
  ],
  [
    "Stejným tlačítkem se vrať z mapy k hraní.",
    "Press the same button to leave the overview and resume playing."
  ],
  [
    "Nabídka hry",
    "Pause menu"
  ],
  [
    "Otevři nabídku hry. Je v ní pokračování, návrat ke kontrolnímu bodu i restart.",
    "Open the pause menu. You can resume, return to a checkpoint, or restart here."
  ],
  [
    "Pokračování",
    "Resume"
  ],
  [
    "V nabídce zvol Pokračovat a vrať se k postavě.",
    "Select Resume in the menu to return to your character."
  ],
  [
    "Od kontrolního bodu",
    "Leave the checkpoint"
  ],
  [
    "Dojdi kousek doprava a vyzkoušej návrat k lucerně.",
    "Walk a little way to the right, then try returning to the lantern."
  ],
  [
    "Nabídka návratu",
    "Return menu"
  ],
  [
    "Otevři nabídku ještě jednou. Teď použijeme kontrolní bod.",
    "Open the menu again. This time you'll use the checkpoint."
  ],
  [
    "Zpět od checkpointu",
    "Return to checkpoint"
  ],
  [
    "Vyber Zpět od checkpointu. Panáček se vrátí k lucerně.",
    "Select Return to checkpoint. Little Guy returns to the lantern."
  ],
  [
    "Do cíle",
    "Reach the exit"
  ],
  [
    "Dojdi doprava k vítězné bráně.",
    "Walk right to the exit gate."
  ]
]
);
