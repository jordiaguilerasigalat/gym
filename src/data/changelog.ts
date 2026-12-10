// Novetats que es mostren a l'inici després d'una actualització.
// Per a anunciar-ne de noves, afig una entrada al principi amb un `id` nou.

export type Release = { id: string; date: string; title: string; items: string[] };

export const CHANGELOG: Release[] = [
  {
    id: '2026-12-10c',
    date: '2026-12-10',
    title: 'Revisió a fons',
    items: [
      'Pla de 5 dies a Casa: el dia D proposava rem en politja (que no tens). Ara és «Rem inclinat amb dues manuelles».',
      'Exercicis nous per a casa: rem amb el pit recolzat al banc, rem inclinat amb dues manuelles i pont de glutis a una cama (substitueix el hip thrust, més exigent que el pont normal).',
      'Exercicis sense pes (flexions, abdominals, pont de glutis…): ja no diuen «tanteja amb un pes» ni «mantín la càrrega».',
      'Quan arribes a les manuelles de 14 kg: ja no et diu alhora «puja a 15 kg» i «ja arribes al màxim», i et proposa pujar repeticions en lloc de tornar al mínim.',
      'Instruccions de «Com es fa» per a 8 exercicis que no en tenien, i foto correcta del rem en màquina.',
      'A Casa, la regla de «quant pujar» ja no parla de barra ni màquines.',
    ],
  },
  {
    id: '2026-12-10b',
    date: '2026-12-10',
    title: 'Fotos amb manuelles',
    items: [
      'L’esquat búlgar ara es mostra amb manuelles (abans eixia una barra).',
      'Fotos noves per al press Arnold, el pullover amb manuella, el pes mort a una cama i els bessons amb manuella.',
    ],
  },
  {
    id: '2026-12-10a',
    date: '2026-12-10',
    title: 'Exercicis de pes corporal',
    items: [
      'En flexions i altres exercicis sense pes ja no et diu que puges el pes: et proposa més repeticions, baixar més lent o passar a una variant més difícil (per exemple, de flexions normals a declinades).',
      'La casella de pes es diu «Pes extra (kg)» i la pots deixar a 0.',
      'Sense pes extra, no hi ha botó de sèrie descendent.',
    ],
  },
  {
    id: '2026-12-09u',
    date: '2026-12-09',
    title: 'Variants de flexions',
    items: [
      'Noves flexions: inclinades (mans en un banc), declinades (peus en un banc) i diamant (mans juntes).',
      'A la fitxa de qualsevol flexió hi ha una guia amb dibuixos de quina part del pit, espatla i tríceps treballa cada variant i quan usar-la.',
      'Si no et va bé una flexió, el canvi d’exercici et proposa primer les altres variants.',
    ],
  },
  {
    id: '2026-12-09t',
    date: '9/12/2026',
    title: 'Flexions',
    items: [
      'La sessió exprés fa flexions per al pit (sense material).',
      'A casa, els creuats en politja del Dia C es fan amb flexions (abans, obertures).',
      'Si les vols també al gimnàs: Pla → Editar exercicis → Afegir «Flexions».',
    ],
  },
  {
    id: '2026-12-09s',
    date: '9/12/2026',
    title: '8 millores',
    items: [
      '🔔 Avís del descans amb el mòbil bloquejat o en una altra app (activa’l quan t’ho pregunte en entrenar).',
      '⬆︎ Quan toca pujar pes, la targeta de l’exercici ho diu en gran: «Hui puges a X kg».',
      'Si poses més pes del que tens en el lloc (p. ex. 20 kg amb manuelles de 14), t’avisa.',
      'En acabar, cada exercici diu què toca la pròxima vegada.',
      '🔁 Si canvies el mateix exercici «només hui» 2 vegades, et proposa fer-ho sempre.',
      '⚡ Sessió exprés de 20–25 min (cos sencer en circuit): en els dies de descans i quan tries «30 min».',
      'En passar a un altre exercici, la pantalla torna dalt sola.',
      '💾 Còpia de seguretat cada setmana d’un toc (Drive o WhatsApp), també en acabar l’entrenament.',
    ],
  },
  {
    id: '2026-12-09r',
    date: '9/12/2026',
    title: 'Sèrie descendent sense descans',
    items: ['Quan afegeixes una sèrie descendent (↓ Descendent), ja no salta el descans: es fa seguida, només baixant el pes.'],
  },
  {
    id: '2026-12-09q',
    date: '9/12/2026',
    title: 'Ajustos després de provar 2 setmanes',
    items: [
      'Si una setmana tries fer 2 dies (o 4), el comptador d’inici i la ratxa compten eixe objectiu i no el de sempre.',
      'Les sessions adaptades d’eixes setmanes surten a l’historial com a «Sessió adaptada».',
      '«El teu camí» ja no compta com a fallada la setmana en curs, i les sessions extra no tapen les que falten.',
      'En canviar un exercici, primer et proposa els que no fas ja un altre dia, per a no repetir.',
      'Les sessions extra ja no proposen elevacions frontals (els presses ja les treballen).',
    ],
  },
  {
    id: '2026-12-09p',
    date: '9/12/2026',
    title: 'Avís en acabar cada exercici',
    items: [
      'Quan fas l’última sèrie d’un exercici, t’avisa abans de passar al següent: «✅ Acabat».',
      'Pots fer «＋ Una sèrie més» amb el mateix pes o «＋ Una més» pujant el pes, o passar al següent.',
      'Si has arribat al màxim de repeticions, t’ho diu per si vols provar amb més pes.',
    ],
  },
  {
    id: '2026-12-09o',
    date: '9/12/2026',
    title: 'Guardar o no en acabar',
    items: [
      'En acabar un entrenament et pregunta: «💾 Sí, guardar-lo» o «🧪 No, era una prova».',
      'Abans de fer-ho, et torna a preguntar si n’estàs segur, per si de cas.',
      'Si no el guardes, no compta per a res i el pròxim entrenament és el mateix que tocava.',
    ],
  },
  {
    id: '2026-12-09n',
    date: '9/12/2026',
    title: 'Mode prova',
    items: [
      '🧪 Per a simular sense guardar res: a baix de l’inici («Fer una prova sense guardar») o en Ajustos.',
      'Pots entrenar, canviar el material, provar sessions extra o el pla. Una barra groga et recorda que estàs en prova.',
      'En eixir (o si tanques l’app), les teues dades tornen exactament com estaven.',
    ],
  },
  {
    id: '2026-12-09m',
    date: '9/12/2026',
    title: 'Material nou i alternar exercicis',
    items: [
      'Si compres material (per exemple, barra i discos), marca’l en Ajustos → Llocs d’entrenament: et diu què canvia en el pla i quants exercicis nous pots fer.',
      'Amb la barra pots posar el pes màxim que tens (barra + discos) i els pesos proposats no en passaran.',
      'En «El pla a Casa», toca un exercici per a triar com el fas ací o per a 🔁 alternar-ne diversos: cada sessió et posa el que fa més temps que no fas (un dia amb barra i l’altre amb manuelles, per exemple).',
    ],
  },
  {
    id: '2026-12-09l',
    date: '9/12/2026',
    title: 'Casa: només manuelles',
    items: [
      'El lloc «Casa» ja no compta amb barra: tot es fa amb manuelles (fins a 14 kg), el banc i l’el·líptica.',
      'A casa, el press de banca i el pes mort romanés es fan amb manuelles, amb el pes proposat per a manuelles.',
      'Si algun dia compres una barra, marca-la en Ajustos → Llocs d’entrenament → Casa.',
    ],
  },
  {
    id: '2026-12-09k',
    date: '9/12/2026',
    title: 'Entrenar un dia que no tocava',
    items: [
      'Els dies de descans, a dalt de tot: «T’apetix moure’t hui?» amb 🏋️ Gimnàs o 🏃 Altra activitat.',
      'Gimnàs → ⏩ Avançar la sessió: fas hui la que tocava i tot el calendari es desplaça una sessió.',
      'Gimnàs → ✨ Sessió extra diferent: el programa et proposa una sessió curta amb el que menys has fet esta setmana i deixa descansar el que vas treballar ahir. No mou la rotació.',
      'Les sessions extra es guarden en l’historial i compten en la setmana, amb el seu nom («Extra: espatles, bíceps…»).',
    ],
  },
  {
    id: '2026-12-09j',
    date: '9/12/2026',
    title: 'Entrenar a casa o en un altre gimnàs',
    items: [
      'A l’inici tries on entrenes hui: 🏋️ Gimnàs o 🏠 Casa (o els llocs que afegisques).',
      'Cada lloc té el seu material (Ajustos → Llocs d’entrenament). Casa ve amb manuelles de fins a 14 kg, barra, banc i el·líptica.',
      'Els exercicis que no es poden fer allí es canvien sols per uns altres dels mateixos músculs (⇄). El pla de sempre no es toca.',
      'Si no vols fer un exercici, «⇄ Canviar exercici» et proposa els millors substituts que pots fer on estàs; pots triar «Sempre a Casa» (o al gimnàs).',
      'Quan arribes al pes màxim de les teues manuelles, et proposa més repeticions, més lentes i després una variant més difícil.',
      'Si canvies de gimnàs: edita el seu material o afig un lloc nou.',
    ],
  },
  {
    id: '2026-12-09i',
    date: '9/12/2026',
    title: 'Canviar exercicis',
    items: [
      'Mentre entrenes, «⇄ Canviar exercici» està dalt de tot, al costat del nom.',
      'Tries si el canvi és només per a hui (màquina ocupada) o també per al pla (al teu gimnàs no es pot fer): manté les sèries i repeticions.',
      'Des de l’inici, «⇄ Canviar algun exercici d’este dia» abans de començar.',
    ],
  },
  {
    id: '2026-12-09h',
    date: '9/12/2026',
    title: 'Cronòmetre de caminades i activitats',
    items: [
      '«▶ Començar caminada» a l’inici: el temps es compta sol, amb pausa.',
      'En acabar, poses els km (i pots corregir els minuts) i guardes. Si tanques l’app abans, t’espera a l’inici.',
      'L’el·líptica també apunta km.',
      'Si se t’oblida el cronòmetre: «✎ Ja l’he feta» a l’inici i poses els km i els minuts.',
    ],
  },
  {
    id: '2026-12-09g',
    date: '9/12/2026',
    title: 'Caminades, objectius i més',
    items: [
      '🚶 «Caminada feta» d’un toc a l’inici (recorda la teua distància). Si el dia abans vas fer cames, t’avisa que la faces suau, i si una setmana camines menys del normal, també.',
      'Les caminades i les altres activitats ara surten a l’historial i al resum de la setmana.',
      '🆕 Exercicis nous: la primera vegada et mostra el vídeo i «Com es fa» obert.',
      '🎯 Objectius: marca en un exercici, pes, cintura o km caminats, amb barra de progrés.',
      '🧘 Mobilitat guiada de 10 min per als dies de descans.',
      'Cada sessió de l’historial es compara amb l’anterior o amb la de fa unes 4 setmanes.',
      'La còpia de seguretat ara inclou les fotos, i l’app arranca el doble de ràpid. Baix de tot de l’inici veus quan es va actualitzar.',
    ],
  },
  {
    id: '2026-12-09f',
    date: '9/12/2026',
    title: 'Pla de 3 dies revisat',
    items: [
      'Dia A: hip thrust en lloc del segon pes mort romanés (més gluti i menys càrrega a l’esquena baixa).',
      'Dia B: face pull per a la part de darrere de l’espatla i la postura. Dia C: creuats en politja (pit) i elevacions laterals en politja.',
      'Superseries als accessoris (🔗) perquè la sessió no s’allargue.',
      'Esforç per exercici: als principals, RIR 2–3 (mai al límit amb dèficit); als accessoris pots apurar més.',
      'Escalfament complet només al primer exercici de cada múscul; als següents, 1 sèrie d’aproximació.',
      'Menjar en segon pla: a Cos només veus 3 consells senzills; les calories, el menú i la llista de la compra queden plegats per si algun dia els vols.',
    ],
  },
  {
    id: '2026-12-09e',
    date: '9/12/2026',
    title: 'Pla que s’adapta a tu',
    items: [
      'Plans de 3, 4 o 5 dies dissenyats com ho faria un entrenador (Ajustos → «Pla segons els dies que vas»), amb vista prèvia i sèries per múscul.',
      '«Esta setmana vaig 2 · 3 · 4 · 5 dies» a l’inici: la setmana es redissenya tenint en compte el que ja has fet.',
      'Si tornes després de dies sense entrenar, els pesos baixen una mica; les setmanes amb poques sessions no fan avançar el bloc.',
      'Nova pantalla «El teu camí»: blocs dels pròxims mesos i què pots esperar en força, pes i cintura, segons com vas complint.',
    ],
  },
  {
    id: '2026-12-09d',
    date: '9/12/2026',
    title: 'Temps, rècords i activitats',
    items: [
      'Altres activitats: córrer, bici, el·líptica, caminar o les que crees tu, amb cronòmetre, distància i calories aproximades.',
      '«Quant de temps tens?»: tria 30, 45 o 60 min i l’app retalla el final del pla. Mentre entrenes, veus quant et queda i a quina hora acabes.',
      'Descans intel·ligent: si una sèrie t’ha costat molt, descanses una mica més. En Ajustos tens descansos més curts o més llargs.',
      'Exercicis propis amb foto, botó «Veure vídeo» i mapa del cos amb els músculs que treballa cada exercici.',
      'Progrés: rècords personals, resum de cada mes i mapa dels músculs entrenats esta setmana.',
      'Botó «‹ Arrere» sempre visible. Si l’app no carrega, apareix «Reparar», i les versions noves s’instal·len senceres abans d’usar-se.',
    ],
  },
  {
    id: '2026-12-09c',
    date: '9/12/2026',
    title: 'Exercicis',
    items: [
      'Nou botó «Exercicis» a l’inici: tots els exercicis amb fotos, com es fan i errors típics, sense començar la sessió.',
      'En «Pròxim entrenament», toca qualsevol exercici per a veure’n la fitxa.',
      'Durant l’entrenament tries l’ordre: «☰ Fer un altre exercici» o «▶ Fer-lo ara».',
      'Colors nous en verd fosc, també en la icona.',
    ],
  },
  {
    id: '2026-12-09b',
    date: '9/12/2026',
    title: 'Tu tries l’ordre',
    items: [
      'Durant l’entrenament pots fer els exercicis en l’ordre que vulgues: «☰ Fer un altre exercici» o «▶ Fer-lo ara» en la llista. Si no tries res, se segueix l’ordre del pla.',
      'Colors nous: verd fosc en lloc del taronja, també en la icona.',
      'Esforç (RIR), escalfament calculat, discos, rècords en directe, superseries, notes, «Desfer», «Ocupat? Canviar», «Com es fa», escalfament i estiraments guiats.',
      'Bloc 2 (volum i força), resum de la setmana, gràfica Força i pes, mesures, proteïna, fotos de progrés, tema fosc i còpia de seguretat més segura.',
    ],
  },
  {
    id: '2026-12-09',
    date: '9/12/2026',
    title: 'Gran actualització',
    items: [
      'Esforç (RIR) de cada sèrie, escalfament calculat, calculadora de discos i rècords en directe.',
      'Superseries, cada costat a part, notes per exercici, «Desfer» i «Ocupat? Canviar».',
      '«Com es fa» en cada exercici, i escalfament i estiraments guiats.',
      'Bloc 2 i següents (volum i força) i avís quan toca descàrrega.',
      'Resum de la setmana, gràfica Força i pes, mesures, proteïna, fotos de progrés i llista de la compra.',
      'Tema fosc, lletra gran, dreceres de la icona i còpia de seguretat més segura.',
    ],
  },
];
