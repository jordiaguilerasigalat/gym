// Novetats que es mostren a l'inici després d'una actualització.
// Per a anunciar-ne de noves, afig una entrada al principi amb un `id` nou.

export type Release = { id: string; date: string; title: string; items: string[] };

export const CHANGELOG: Release[] = [
  {
    id: '2026-12-28b',
    date: '2026-12-28',
    title: 'Pes orientatiu per a començar',
    items: [
      'La primera vegada que fas un exercici, el pes ja ve posat amb un valor orientatiu i prudent. El pots canviar.',
      'Des de la segona vegada, l’app proposa el pes segons el que vas fer: puja quan arribes al sostre de repeticions i baixa si no arribes.',
    ],
  },
  {
    id: '2026-12-28a',
    date: '2026-12-28',
    title: 'Flexions al final, a casa',
    items: [
      'A casa, els dies A i B (els de més pit) acaben amb 3 sèries de flexions, quasi al límit: les manuelles de casa no pugen prou per al pit.',
      'Apunta les repeticions i puja 1–2 per setmana. Quan la primera sèrie passe de 20, l’app canvia a les flexions declinades (peus damunt del banc).',
    ],
  },
  {
    id: '2026-12-21a',
    date: '2026-12-21',
    title: 'Si et saltes un dia',
    items: [
      'Si no entrenes un dia que tocava (per exemple dimecres) i entrenes després (dijous), l’app et pregunta quina sessió vols fer: la del dia que et vas saltar o la següent.',
      'També pots combinar-les en una sola sessió si no penses fer la següent: l’app tria els exercicis que més falten d’esta setmana.',
    ],
  },
  {
    id: '2026-12-14s',
    date: '2026-12-14',
    title: 'Recordatori de mesures sense foto',
    items: ['L’avís del calendari ara diu «📏 Mesures: pes, cintura i pit», sense la foto. Per a canviar-lo, esborra l’antic del calendari i torna a afegir els recordatoris des d’Ajustos.'],
  },
  {
    id: '2026-12-14r',
    date: '2026-12-14',
    title: 'Temps previst més real',
    items: [
      'La durada ara ho compta tot: escalfament general (6 min), totes les sèries (també les d’aproximació, encara que no hages apuntat pesos) i els estiraments finals (5 min).',
      'Si tries un temps (30, 45 o 60 min), l’escalfament i els estiraments també hi caben.',
    ],
  },
  {
    id: '2026-12-14p',
    date: '2026-12-14',
    title: 'Temps previst a cada lloc',
    items: [
      'A la pàgina principal, 🏋️ Gimnàs i 🏠 Casa van un al costat de l’altre i davall de cada un diu quant durarà la sessió sencera, sense retallar res.',
      'Els dies que ja has entrenat o descanses, «Veure el pròxim entrenament» també diu quant durarà.',
    ],
  },
  {
    id: '2026-12-14m',
    date: '2026-12-14',
    title: 'Alternatives segons on entrenes',
    items: [
      'En la fitxa d’un exercici, «Altres del mateix múscul» només mostra els que pots fer on entrenes (casa o gimnàs). Els altres, amb «Mostrar també els altres».',
      'Si l’exercici és del teu pla, «⇄ Canviar» el substitueix en eixe lloc d’un toc.',
    ],
  },
  {
    id: '2026-12-14l',
    date: '2026-12-14',
    title: 'Caminades de la setmana a dalt',
    items: ['Al costat de «Gym» veus quantes caminades portes esta setmana, amb els km i el temps. Toca-ho per a anar a les activitats.'],
  },
  {
    id: '2026-12-14k',
    date: '2026-12-14',
    title: 'La foto, només a Cos',
    items: ['L’inici ja no demana la foto de la setmana: la pots fer quan vulgues des del registre de Cos, on apuntes el pes i les mesures.'],
  },
  {
    id: '2026-12-14j',
    date: '2026-12-14',
    title: 'Sèries més ràpides i estirament amb dibuix',
    items: [
      'En acabar una sèrie, la següent ja porta les mateixes repeticions i el mateix pes: si és igual, només has de tocar «Fet».',
      'L’estirament de glutis «figura 4» ara té una foto i s’explica pas a pas.',
    ],
  },
  {
    id: '2026-12-14i',
    date: '2026-12-14',
    title: 'Diferència pit − cintura',
    items: [
      'A Cos hi ha una targeta nova «📐 Pit − cintura» amb la diferència i com evoluciona.',
      'L’objectiu és arribar a 20–25 cm: si puja, vas bé encara que el pit i la cintura baixen.',
    ],
  },
  {
    id: '2026-12-14h',
    date: '2026-12-14',
    title: 'Esborrar pesos i mesures',
    items: [
      'En el registre de Cos, «🗑️ Esborrar les dades d’este dia» esborra el que havies apuntat eixe dia.',
      'A Ajustos, «Esborrar el pes i les mesures» ho esborra tot d’una vegada, sense tocar els entrenaments.',
    ],
  },
  {
    id: '2026-12-14g',
    date: '2026-12-14',
    title: 'La foto, amb les mesures',
    items: [
      'En el registre de Cos, davall de la cintura i el pit, ara pots fer la foto de davant i la de perfil amb un toc cada una.',
      'Dalt hi ha el que cal el diumenge (pes, cintura, pit i foto) i davall, a part, el que és opcional.',
    ],
  },
  {
    id: '2026-12-14f',
    date: '2026-12-14',
    title: 'Menys coses a apuntar i començar de zero',
    items: [
      'Ja no cal apuntar res cada dia: el pes, la cintura i el pit només es demanen el dia de les mesures (diumenge). Passos, son i proteïna són opcionals.',
      'A Ajustos → «Començar de zero» pots esborrar l’historial i que el bloc 1 comence hui. El pla i els ajustos es queden.',
    ],
  },
  {
    id: '2026-12-14e',
    date: '2026-12-14',
    title: 'El pit, amb el pes i la cintura',
    items: [
      'La mesura del pit ara està en el registre del dia (Cos), al costat de la cintura. Les que ja tenies s’hi han passat.',
      'Té el seu historial com la cintura, amb el canvi des del principi, i entra en les mesures de cada diumenge i en la revisió del mes.',
      'Mesura’l a l’altura dels mugrons, amb els braços relaxats i sense inflar el pit.',
    ],
  },
  {
    id: '2026-12-14d',
    date: '2026-12-14',
    title: 'Buscar exercicis segons on estàs',
    items: [
      'En «🔍 Buscar un altre», en afegir un exercici i en editar el pla, ara només surten els exercicis que pots fer amb el material d’on estàs (a Casa, res de màquines ni barra).',
      'Els del mateix múscul que l’exercici que canvies van primer.',
      'Si en vols veure algun altre igualment, hi ha l’opció «mostrar també els altres».',
    ],
  },
  {
    id: '2026-12-14c',
    date: '2026-12-14',
    title: 'Dalt a la dreta: la setmana i Ajustos',
    items: [
      'Un anell que s’omple amb els entrenaments de la setmana (1/3, 2/3… i ✓ quan la completes). Si el toques, obri l’historial.',
      'La roda ⚙️ obri Ajustos directament.',
    ],
  },
  {
    id: '2026-12-14b',
    date: '2026-12-14',
    title: 'Sessió llarga de 75 min',
    items: [
      'A «Quant de temps tens?» hi ha «75 min (pit extra)»: una sèrie més en els exercicis de pit i 30 s més de descans en els principals, per a moure més pes.',
      'Si eixe dia no toquen cames, en acabar et proposa 10–15 min d’el·líptica o bici suau.',
    ],
  },
  {
    id: '2026-12-14a',
    date: '2026-12-14',
    title: 'Prioritat al pit i cardio opcional',
    items: [
      'Més pit: de 10 a 13 sèries a la setmana. El dia B comença pel press inclinat (4 sèries, amb les forces fresques) i acaba amb obertures amb manuelles.',
      'A Ajustos pots activar «🚴 Cardio opcional»: 5 min suaus abans d’escalfar, 10–15 min després dels dies sense cames i 20–30 min els dies de descans. Mai molt abans de les peses, perquè no et lleve força.',
    ],
  },
  {
    id: '2026-12-13h',
    date: '2026-12-13',
    title: 'Més proves i un dibuix nou',
    items: [
      'Les flexions en pica ja tenen imatge: un dibuix de la posició de dalt i la de baix.',
      'Abans de publicar cada actualització, l’app es prova sola simulant 2 setmanes d’ús al gimnàs i 3 a casa. Si alguna cosa falla, no s’actualitza.',
    ],
  },
  {
    id: '2026-12-13g',
    date: '2026-12-13',
    title: 'Menys tocs en cada sèrie',
    items: [
      'L’esforç («quantes més en podies fer?») ara es pregunta només a l’última sèrie de cada exercici. És la que més diu i t’estalvia 2–3 tocs per exercici.',
      'Si no arribes al mínim de repeticions, s’apunta sol que has anat al límit, sense preguntar.',
      'Si vols que es pregunte a cada sèrie com abans, ho tens a Ajustos → Durant l’entrenament.',
    ],
  },
  {
    id: '2026-12-13f',
    date: '2026-12-13',
    title: 'Mesures de la setmana',
    items: [
      'Cada diumenge, l’inici et recorda pesar-te, mesurar la cintura i fer-te la foto (davant i perfil). Si se t’oblida, t’ho torna a dir el dilluns.',
      'Amb el mateix pes, la cintura i les fotos són les que diuen si perds greix i guanyes múscul.',
      'Pots canviar el dia (o llevar-ho) a Ajustos → Recordatoris. L’avís del calendari també passa a ser setmanal.',
    ],
  },
  {
    id: '2026-12-13e',
    date: '2026-12-13',
    title: 'Mode genoll delicat',
    items: [
      'A Ajustos pots activar «🦵 Genoll delicat (menisc)».',
      'Les gambades es canvien per pujades al banc, i als exercicis de quàdriceps apareix un recordatori: baixar només fins on no molesta.',
      'Després d’un dia de cames, l’app et pregunta com ha anat el genoll. Si ha molestat, la pròxima vegada et proposa un 10 % menys de pes en aquests exercicis.',
    ],
  },
  {
    id: '2026-12-13d',
    date: '2026-12-13',
    title: 'Revisió del mes',
    items: [
      'Cada 4 setmanes, a l’inici apareix «Toca la revisió del mes»: sessions fetes, cintura, pes mitjà, força dels exercicis principals, proteïna i passos.',
      'Et diu què fer pensant en quedar definit: seguir igual, menjar una mica menys, menjar una mica més si baixes massa ràpid, o primer ser constant.',
      'Si tens fotos de progrés, ensenya la del principi del mes al costat de la d’ara. També la pots obrir quan vulgues amb el botó «📋 Revisió del mes».',
    ],
  },
  {
    id: '2026-12-13c',
    date: '2026-12-13',
    title: 'Quan un exercici s’encalla',
    items: [
      'Si fas 3 sessions seguides amb el mateix pes sense guanyar repeticions, l’app t’ho diu abans de començar l’exercici i et proposa què fer segons el cas.',
      'Si et sobraven repeticions: apurar més. Si vas al límit: un pas arrere (un 10 % menys, ja posat) per a agafar carrera. Si no: una sèrie més.',
      'Si fa 5 sessions o més: canviar a una variant concreta durant 4–6 setmanes.',
    ],
  },
  {
    id: '2026-12-13b',
    date: '2026-12-13',
    title: 'Escala per a seguir progressant amb 14 kg',
    items: [
      'Quan ja treballes amb el pes màxim que tens a casa, l’app et proposa un pas cada vegada: 1) arribar al sostre de repeticions, 2) baixar en 3 s, 3) afegir 1 s de pausa a baix, 4) una sèrie més.',
      'Cada vegada que arribes al sostre en totes les sèries, passes al pas següent. Durant les sèries tens un recordatori curt (p. ex. «⏬ Baixa en 3 s»).',
      'Quan completes l’escala, et diu quina variant més difícil fer (p. ex. de l’esquat goblet a l’esquat búlgar).',
    ],
  },
  {
    id: '2026-12-13a',
    date: '2026-12-13',
    title: 'Còpia automàtica a Google Drive',
    items: [
      'En Ajustos → Les teues dades, «Configurar la còpia automàtica»: uns passos guiats per a crear un xicotet script en el teu compte de Google (una sola vegada).',
      'Després, cada vegada que acabes un entrenament, la còpia es guarda sola en la carpeta «Gym còpies» del teu Drive: un fitxer per setmana i les últimes 12.',
      'Si no hi ha cobertura, es torna a provar sola quan torna la connexió. Les fotos no hi van (ocupen molt): per a elles, la còpia normal.',
    ],
  },
  {
    id: '2026-12-10i',
    date: '2026-12-10',
    title: 'Descans a la teua manera',
    items: [
      'En Ajustos → Descansos, l’opció nova «A la meua manera» et deixa triar els segons exactes del descans: uns per als exercicis principals i uns altres per als accessoris.',
    ],
  },
  {
    id: '2026-12-10h',
    date: '2026-12-10',
    title: 'Botó «Arrere» flotant',
    items: [
      'El botó per a tornar ara flota a baix a l’esquerra, on arriba el polze, i sempre està a la vista.',
      'Durant l’entrenament continua dalt, perquè no tape «Sèrie feta».',
      'En «El meu pla», l’objectiu ja diu «quedar definit amb un pes semblant».',
    ],
  },
  {
    id: '2026-12-10g',
    date: '2026-12-10',
    title: 'Més pit',
    items: [
      'El pit passa de 8 a 10 sèries per setmana: press de banca a 4 sèries el dia A i creuats (o obertures a casa) a 3 sèries el dia C.',
    ],
  },
  {
    id: '2026-12-10f',
    date: '2026-12-10',
    title: 'Pla per a quedar definit amb el teu pes',
    items: [
      'Objectiu: recomposició (perdre greix i guanyar múscul amb un pes semblant). «El teu camí» ja no preveu baixar molt de pes: mira la cintura i la força.',
      'Més braços: curl martell i extensió de tríceps sobre el cap al dia A (abans només hi havia 2 sèries setmanals de cada).',
      'A Casa, els exercicis principals amb manuelles de cames, esquena i pit van a 10–15 repeticions: amb 14 kg és la manera de seguir progressant.',
      'A Casa, el dia A fa esquat goblet (amb les dues cames) i el búlgar queda per al dia B: menys treball a una sola cama.',
      'Notes de tècnica per al genoll operat en l’esquat goblet, el búlgar i les gambades.',
    ],
  },
  {
    id: '2026-12-10e',
    date: '2026-12-10',
    title: 'Inici simplificat (de prova)',
    items: [
      'Els dies d’entrenament, dalt de tot: Gimnàs o Casa, el botó de començar, els exercicis d’hui i com vas de setmana.',
      'Els detalls (canviar de dia, temps disponible, descàrrega, llista d’exercicis) estan plegats en «Veure i ajustar».',
      'Els dies de descans, el pròxim entrenament també està plegat. Per a una sessió extra, tria el lloc dins de «🏋️ Gimnàs».',
      'Si no t’agrada, desactiva «Inici simplificat» en Ajustos i torna l’inici d’abans.',
    ],
  },
  {
    id: '2026-12-10d',
    date: '2026-12-10',
    title: 'Entrenar és més àgil',
    items: [
      'Durant l’entrenament, el pes, les repeticions i el botó «✓ Sèrie feta» estan dalt de tot: ja no cal moure la pantalla entre sèrie i sèrie.',
      'La foto, el vídeo i «Com es fa» passen davall dels botons. Les opcions que s’usen poc (repetir, descendent, saltar, al fallo, molèstia, nota) estan en «Més opcions».',
      '«Sèrie feta» és ara el botó principal; el cronòmetre de la sèrie, al costat.',
      'La pregunta d’esforç després de cada sèrie ocupa la meitat.',
      'L’escalfament general ix al principi, abans de la primera sèrie.',
      'A l’inici, el botó «Començar» està dalt de tot, amb els exercicis, la durada i el lloc.',
    ],
  },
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
