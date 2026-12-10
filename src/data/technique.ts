// Tècnica de cada exercici: músculs que treballa, punts clau i errors típics.
// Orientatiu: si un exercici et fa mal (no cansament, mal), para i consulta un professional.

export type Technique = {
  /** Músculs principals (i secundaris) */
  muscles: string;
  points: string[];
  errors: string[];
};

const t = (muscles: string, points: string[], errors: string[]): Technique => ({ muscles, points, errors });

export const TECHNIQUE: Record<string, Technique> = {
  // ---------- Pla: Dia A ----------
  esquat: t(
    'Quàdriceps i glutis (també adductors, lumbars i abdomen)',
    [
      'Peus a l’amplada dels muscles, puntes una mica obertes; el pes repartit en tot el peu.',
      'Agafa aire, tensa l’abdomen i baixa tirant el maluc arrere i avall alhora.',
      'Els genolls segueixen la direcció de les puntes; baixa fins que la cuixa quede paral·lela o un poc més si mantens l’esquena neutra.',
      'Puja empenyent el terra, amb el pit alt, i trau l’aire al final.',
    ],
    ['Genolls que cauen cap a dins.', 'Alçar els talons o tirar el pes a les puntes.', 'Arredonir la part baixa de l’esquena al fons.'],
  ),
  'press-banca': t(
    'Pit (també tríceps i part davantera de l’espatla)',
    [
      'Omòplats junts i avall, un arc lleu a l’esquena i els peus ben recolzats.',
      'Agarre un poc més ample que els muscles; canells rectes damunt dels colzes.',
      'Baixa controlat fins a la part baixa del pit amb els colzes a uns 45–60° del cos.',
      'Empeny cap amunt i un poc cap arrere, sense perdre la posició dels omòplats.',
    ],
    ['Obrir els colzes a 90° (carrega l’espatla).', 'Rebotar la barra en el pit.', 'Alçar el cul del banc.'],
  ),
  'rem-maquina': t(
    'Esquena: dorsals, romboides i trapezi mitjà (també bíceps)',
    [
      'Pit recolzat al coixí durant tota la sèrie.',
      'Comença el moviment acostant els omòplats, després tira amb els colzes.',
      'Porta els colzes cap arrere fregant el cos i aguanta mig segon.',
      'Torna estirant els braços del tot, sense deixar caure el pes.',
    ],
    ['Separar el pit del coixí per a fer impuls.', 'Tirar només amb els braços, sense moure els omòplats.', 'Alçar els muscles cap a les orelles.'],
  ),
  'romanes-manuelles': t(
    'Isquiotibials i glutis (també lumbars)',
    [
      'Genolls lleugerament flexionats i fixos durant tot el moviment.',
      'Baixa tirant el maluc arrere, amb les manuelles fregant les cames.',
      'Esquena recta i mirada al terra un metre per davant.',
      'Baixa fins que notes estirar la part de darrere de la cuixa (sol ser per davall del genoll) i puja apretant glutis.',
    ],
    ['Arredonir l’esquena per a arribar més avall.', 'Doblegar massa els genolls (es converteix en esquat).', 'Separar les manuelles de les cames.'],
  ),
  'elevacions-laterals': t(
    'Espatla (part lateral del deltoide)',
    [
      'De peu, un poc inclinat cap avant, colzes lleugerament flexionats.',
      'Puja els braços cap als costats fins a l’altura dels muscles, guiant amb els colzes.',
      'Baixa lentament (2–3 segons), sense deixar caure les manuelles.',
    ],
    ['Fer impuls amb el cos.', 'Pujar més amunt dels muscles i encongir el trapezi.', 'Massa pes: es perd el recorregut.'],
  ),
  planxa: t(
    'Abdomen i cos sencer (estabilitat)',
    [
      'Colzes davall dels muscles i el cos recte del cap als talons.',
      'Apreta glutis i abdomen, com si et prepararen per a rebre un colp.',
      'Respira de manera curta i tranquil·la sense perdre la tensió.',
    ],
    ['Deixar caure el maluc (carrega les lumbars).', 'Alçar massa el cul.', 'Aguantar la respiració.'],
  ),

  // ---------- Pla: Dia B ----------
  'romanes-barra': t(
    'Isquiotibials i glutis (també lumbars i agarre)',
    [
      'Barra fregant les cuixes, genolls lleugerament flexionats i fixos.',
      'Tira el maluc arrere mantenint l’esquena neutra i els dorsals tensos.',
      'Baixa fins a mitjan tíbia o on notes l’estirament sense arredonir-te.',
      'Puja empenyent el maluc avant fins a quedar dret, sense tirar-te arrere.',
    ],
    ['Separar la barra del cos.', 'Hiperextendre l’esquena a dalt.', 'Convertir-ho en un esquat doblegant els genolls.'],
  ),
  'press-inclinat': t(
    'Pit (part alta), espatla davantera i tríceps',
    [
      'Banc a 30° com a màxim; omòplats junts i avall.',
      'Manuelles a l’altura del pit, colzes un poc per davall dels muscles.',
      'Empeny cap amunt ajuntant lleugerament les manuelles, sense xocar-les.',
      'Baixa controlat fins a notar un bon estirament al pit.',
    ],
    ['Banc massa inclinat (treballa sobretot l’espatla).', 'Rebotar a baix.', 'Perdre la posició dels omòplats al final de la sèrie.'],
  ),
  'jalo-pit': t(
    'Dorsals (també bíceps i part posterior de l’espatla)',
    [
      'Agarre un poc més ample que els muscles; cuixes ben subjectes.',
      'Pit amunt i un lleu tir cap arrere del tronc (uns 10–15°).',
      'Tira la barra cap a la part alta del pit portant els colzes avall i cap als costats.',
      'Puja controlat fins a estirar els braços del tot.',
    ],
    ['Tirar la barra darrere del cap.', 'Balancejar-se cap arrere per a fer impuls.', 'Recorregut curt sense estirar a dalt.'],
  ),
  premsa: t(
    'Quàdriceps i glutis',
    [
      'Peus al mig de la plataforma, a l’amplada del maluc.',
      'Cul i lumbars ben recolzats en el respatller durant tot el moviment.',
      'Baixa fins on el maluc no s’aixeca del seient (genolls cap al pit).',
      'Empeny amb tot el peu sense bloquejar del tot els genolls a dalt.',
    ],
    ['Baixar tant que s’aixeca el cul (carrega les lumbars).', 'Bloquejar els genolls amb força.', 'Genolls que cauen cap a dins.'],
  ),
  'curl-biceps': t(
    'Bíceps (també braquial i avantbraç)',
    [
      'Colzes pegats al cos i quiets; muscles avall.',
      'Puja girant el canell (palmell amunt) i apreta a dalt.',
      'Baixa en 2–3 segons fins a estirar el braç.',
    ],
    ['Balancejar el cos per a pujar el pes.', 'Avançar els colzes a dalt.', 'Deixar caure el pes de colp.'],
  ),
  'extensio-triceps': t(
    'Tríceps',
    [
      'Colzes pegats als costats i fixos; un poc inclinat cap avant.',
      'Estira els braços del tot a baix i apreta un segon.',
      'Torna fins que els avantbraços queden un poc per damunt de l’horitzontal.',
    ],
    ['Moure els colzes amunt i avall.', 'Ajudar-se amb el pes del cos.', 'Recorregut curt.'],
  ),

  // ---------- Pla: Dia C ----------
  gambades: t(
    'Quàdriceps i glutis (també equilibri)',
    [
      'Posició de passa llarga: peu de davant sencer en el terra i el de darrere sobre la punta.',
      'Baixa recte, com en un ascensor, fins que el genoll de darrere quasi toque el terra.',
      'El genoll de davant segueix la punta del peu.',
      'Puja empenyent amb el peu de davant. Fes totes les reps d’una cama i després l’altra.',
      'Genoll delicat (menisc): baixa només fins on no notes molèstia dins del genoll; amb el temps guanyaràs recorregut.',
    ],
    ['Passa massa curta (el genoll s’avança molt i molesta).', 'Inclinar el tronc molt cap avant.', 'Genoll de davant cap a dins.'],
  ),
  'press-militar': t(
    'Espatles (part davantera i lateral) i tríceps',
    [
      'Assegut amb el respatller quasi vertical i l’esquena recolzada.',
      'Manuelles a l’altura de les orelles, colzes un poc avançats.',
      'Empeny cap amunt fins a quasi estirar els braços, sense xocar les manuelles.',
      'Baixa controlat fins a l’altura de les orelles.',
    ],
    ['Fer un arc exagerat amb l’esquena.', 'Baixar molt poc.', 'Colzes completament oberts cap als costats.'],
  ),
  'rem-politja': t(
    'Esquena: dorsals, romboides i trapezi (també bíceps)',
    [
      'Assegut amb els genolls un poc flexionats i el tronc dret.',
      'Tira portant els colzes arrere fregant el cos i ajunta els omòplats.',
      'Torna estirant els braços i deixant que els omòplats s’obrin, sense tirar el tronc avant.',
    ],
    ['Balancejar el tronc avant i arrere.', 'Encongir els muscles.', 'Tirar només amb els braços.'],
  ),
  'curl-femoral': t(
    'Isquiotibials',
    [
      'Ajusta la màquina perquè el genoll quede a l’altura de l’eix.',
      'Flexiona el genoll portant el coixí cap als glutis i aguanta un instant.',
      'Torna lentament fins a quasi estirar la cama.',
    ],
    ['Alçar el maluc del seient o del banc.', 'Fer el moviment a colps.', 'Recorregut a mitges.'],
  ),
  bessons: t(
    'Bessons (panxells)',
    [
      'Només la punta del peu sobre la plataforma, genolls quasi estirats.',
      'Baixa els talons tot el que pugues i aguanta 1 segon estirat.',
      'Puja tan amunt com pugues i aguanta 1 segon.',
    ],
    ['Fer rebots ràpids.', 'Doblegar els genolls per a ajudar.', 'Recorregut curt.'],
  ),
  abdomen: t(
    'Abdomen (recte abdominal)',
    [
      'Elevació: espatles recolzades, puja els genolls cap al pit arredonint un poc la pelvis.',
      'Crunch en politja: agenollat, enrotlla el tronc portant les costelles cap al maluc.',
      'Baixa controlat i trau l’aire en la part de més esforç.',
    ],
    ['Fer impuls amb les cames.', 'En el crunch, tirar amb els braços en lloc de l’abdomen.', 'Arquejar les lumbars.'],
  ),

  // ---------- Biblioteca: pit ----------
  'lib-press-banca-manuelles': t('Pit, espatla davantera i tríceps', ['Omòplats junts i avall.', 'Baixa les manuelles als costats del pit amb els colzes a 45–60°.', 'Puja ajuntant-les un poc.'], ['Baixar massa obert de colzes.', 'Perdre el control a baix.']),
  'lib-press-pit-maquina': t('Pit i tríceps', ['Seient amb les nanses a l’altura del pit.', 'Esquena recolzada i omòplats arrere.', 'Empeny sense bloquejar els colzes i torna a poc a poc.'], ['Separar l’esquena del respatller.', 'Recorregut curt.']),
  'lib-press-inclinat-barra': t('Pit (part alta) i espatla davantera', ['Banc a 30°.', 'Baixa la barra a la part alta del pit.', 'Colzes un poc per davall de la barra.'], ['Banc massa inclinat.', 'Rebotar la barra.']),
  'lib-contractora': t('Pit', ['Colzes un poc flexionats i a l’altura del pit.', 'Ajunta els braços apretant el pit i aguanta.', 'Obri fins a notar estirament, sense passar-te.'], ['Obrir massa (estira l’espatla).', 'Encongir els muscles.']),
  'lib-obertures': t('Pit', ['Colzes lleugerament flexionats i fixos.', 'Baixa obrint els braços en arc fins a l’altura del pit.', 'Puja com si abraçares un arbre.'], ['Convertir-ho en un press doblegant els colzes.', 'Baixar massa.']),
  'lib-creuats-politja': t('Pit', ['Un pas avant i tronc un poc inclinat.', 'Porta les mans juntes davant del pit en arc.', 'Torna controlat fins a notar estirament.'], ['Doblegar i estirar els colzes.', 'Fer impuls amb el cos.']),
  'lib-flexions-inclinades': t('Pit (sobretot la part baixa), tríceps i espatla', ['Mans al banc, un poc més obertes que els muscles.', 'Cos recte del cap als talons.', 'Baixa el pit fins tocar quasi el banc i empeny.', 'Com més alt el suport, més fàcil.'], ['Deixar caure el maluc.', 'Obrir els colzes a 90°.']),
  'lib-flexions-declinades': t('Pit (sobretot la part alta), espatla davantera i tríceps', ['Peus al banc i mans a terra, un poc més obertes que els muscles.', 'Abdomen i glutis forts: cos recte, sense arquejar l’esquena.', 'Baixa el pit (no el cap) cap al terra i empeny.', 'Més difícil: comença amb els peus poc alts.'], ['Arquejar l’esquena o pujar el maluc.', 'Dur el cap per davant de les mans.']),
  'lib-flexions-diamant': t('Tríceps i pit', ['Mans juntes davall del pit, amb els dits fent un triangle (o quasi juntes si molesta el canell).', 'Colzes arrimats al cos en baixar.', 'Cos recte i baixa fins a tocar les mans amb el pit.'], ['Obrir els colzes.', 'Forçar si molesta el canell o el colze: separa una mica les mans.']),
  'lib-flexions': t('Pit, tríceps i abdomen', ['Mans un poc més obertes que els muscles.', 'Cos recte com una taula.', 'Baixa el pit a prop del terra i empeny.'], ['Deixar caure el maluc.', 'Colzes a 90° del cos.']),
  'lib-fons': t('Pit (part baixa) i tríceps', ['Inclina el tronc un poc avant.', 'Baixa fins que els colzes facen uns 90°.', 'Puja sense bloquejar de colp.'], ['Baixar massa (carrega l’espatla).', 'Encongir els muscles.']),

  // ---------- Biblioteca: esquena ----------
  'lib-dominades': t('Dorsals i bíceps', ['Comença penjat amb els omòplats avall.', 'Puja fins que la barbeta passe la barra.', 'Baixa del tot controlat.'], ['Fer balancejos.', 'Recorregut a mitges.']),
  'lib-dominades-assistides': t('Dorsals i bíceps', ['Tria el contrapés que et permeta fer el rang de reps.', 'Pit amunt i colzes cap avall.', 'Baixa fins a estirar els braços.'], ['Massa ajuda: no et costa.', 'Encongir els muscles.']),
  'lib-rem-barra': t('Esquena sencera i lumbars', ['Tronc a uns 45°, esquena neutra.', 'Tira la barra cap al melic.', 'Baixa controlat sense moure el tronc.'], ['Alçar el tronc a cada rep.', 'Arredonir l’esquena.']),
  'lib-rem-manuelles': t('Dorsals, romboides i part posterior de l’espatla', ['Inclina el tronc uns 45° amb els genolls una mica flexionats i l’esquena recta.', 'Tira de les dues manuelles cap al maluc, colzes arrimats.', 'Baixa a poc a poc fins a estirar els braços.'], ['Arredonir l’esquena.', 'Alçar el tronc a cada repetició per a fer força.']),
  'lib-rem-pit-recolzat': t('Dorsals, romboides i part posterior de l’espatla', ['Banc inclinat a 30–45°: gita’t de panxa amb el pit recolzat.', 'Tira de les dues manuelles cap al maluc i apreta les escàpules.', 'Baixa estirant bé els braços.'], ['Separar el pit del banc per a fer força.', 'Pujar les espatles cap a les orelles.']),
  'lib-arnold': t('Espatles (sobretot la part davantera i lateral) i tríceps', ['Assegut, manuelles davant de la cara amb els palmells cap a tu.', 'Mentre puges, gira els canells fins que els palmells miren avant.', 'Baixa fent el gir al revés.'], ['Arquejar l’esquena.', 'Baixar de colp.']),
  'lib-pullover-manuella': t('Dorsals i pit', ['Esquena alta recolzada al banc, una manuella agafada amb les dues mans damunt del pit.', 'Baixa-la per darrere del cap amb els colzes una mica flexionats fins a notar l’estirament.', 'Torna dalt tirant amb els dorsals.'], ['Doblegar i estirar els colzes (es converteix en tríceps).', 'Baixar més del que et permet l’espatla.']),
  'lib-romanes-una-cama': t('Isquiotibials i glutis (i equilibri)', ['Dret sobre una cama amb el genoll una mica flexionat, manuella a la mà contrària.', 'Tira el maluc arrere i baixa el tronc amb l’esquena recta; l’altra cama puja arrere.', 'Torna apretant el gluti de la cama de suport.'], ['Obrir el maluc cap a un costat.', 'Arredonir l’esquena per a baixar més.']),
  'lib-bessons-manuella': t('Bessons', ['Punta d’un peu en un esglaó i manuella a la mateixa mà; amb l’altra, agafa’t.', 'Baixa el taló fins a notar l’estirament.', 'Puja de puntetes tan alt com pugues i para 1 s dalt.'], ['Fer rebots.', 'Doblegar el genoll per a ajudar.']),
  'lib-flexions-pica': t('Espatles i tríceps', ['Posició de flexió amb el maluc molt alt (forma de V invertida).', 'Doblega els colzes i baixa el cap entre les mans.', 'Empeny fins a estirar els braços.'], ['Baixar el maluc (es converteix en una flexió normal).', 'Obrir molt els colzes.']),
  'lib-pont-una-cama': t('Glutis i isquiotibials', ['Gitat, un peu a terra i l’altra cama estirada amunt.', 'Puja el maluc empenyent amb el taló i apreta el gluti 1 s dalt.', 'Baixa sense descansar a terra.'], ['Deixar caure el maluc cap a un costat.', 'Empènyer amb les lumbars.']),
  'lib-rem-manuella': t('Dorsals i romboides', ['Mà i genoll recolzats en el banc, esquena recta.', 'Tira la manuella cap al maluc.', 'Baixa estirant bé.'], ['Girar el tronc per a pujar.', 'Tirar cap al pit en lloc del maluc.']),
  'lib-jalo-estret': t('Dorsals i bíceps', ['Agarre estret (triangle).', 'Tira cap a la part alta del pit amb els colzes avall.', 'Puja estirant del tot.'], ['Tirar-se molt arrere.', 'Recorregut curt.']),
  'lib-pullover-politja': t('Dorsals', ['Braços quasi estirats i fixos.', 'Baixa la barra en arc fins a les cuixes.', 'Torna fins a l’altura del cap.'], ['Doblegar els colzes.', 'Ajudar-se amb el tronc.']),
  'lib-pes-mort': t('Glutis, isquiotibials, esquena i agarre', ['Barra sobre el mig del peu, tíbies a prop.', 'Esquena neutra, pit amunt, aire i abdomen tens.', 'Empeny el terra i fes lliscar la barra per les cames.', 'Baixa tirant el maluc arrere.'], ['Arredonir l’esquena.', 'Separar la barra del cos.', 'Tirar amb els braços.']),

  // ---------- Biblioteca: espatles ----------
  'lib-press-militar-barra': t('Espatles i tríceps', ['De peu, glutis i abdomen apretats.', 'Barra des de la clavícula fins dalt del cap.', 'Passa el cap avant quan la barra el supera.'], ['Fer un arc exagerat.', 'Empènyer la barra cap avant.']),
  'lib-press-espatles-maquina': t('Espatles i tríceps', ['Nanses a l’altura de les orelles.', 'Esquena recolzada.', 'Empeny sense bloquejar.'], ['Separar l’esquena.', 'Recorregut curt.']),
  'lib-face-pull': t('Part posterior de l’espatla i trapezi mitjà (salut de l’espatla)', ['Politja a l’altura de la cara, corda.', 'Tira cap a la cara separant les mans.', 'Acaba amb els colzes alts i els punys girats cap arrere.'], ['Massa pes: es fa amb el cos.', 'Colzes baixos.']),
  'lib-ocells': t('Part posterior de l’espatla', ['Tronc inclinat quasi horitzontal.', 'Obri els braços cap als costats amb els colzes un poc flexionats.', 'Baixa lentament.'], ['Ajuntar els omòplats massa (treballa el trapezi).', 'Fer impuls.']),
  'lib-elevacions-frontals': t('Espatla davantera', ['Puja el braç davant fins a l’altura dels muscles.', 'Baixa controlat.'], ['Balancejar el cos.', 'Pujar massa amunt.']),
  'lib-laterals-politja': t('Espatla lateral', ['Politja baixa al costat contrari.', 'Puja el braç cap al costat fins a l’altura del muscle.', 'Baixa lentament.'], ['Inclinar el tronc per a ajudar-se.', 'Encongir el muscle.']),

  // ---------- Biblioteca: cames i glutis ----------
  'lib-esquat-goblet': t('Quàdriceps i glutis', ['Manuella davant del pit, colzes avall.', 'Baixa entre les cames amb el pit alt.', 'Puja empenyent amb tot el peu.', 'Genoll delicat (menisc): baixa només fins on no notes molèstia dins del genoll; amb el temps guanyaràs recorregut.'], ['Alçar els talons.', 'Genolls cap a dins.']),
  'lib-hack': t('Quàdriceps i glutis', ['Esquena recolzada, peus a l’amplada del maluc.', 'Baixa fins on mantens el maluc enganxat.', 'Empeny sense bloquejar.'], ['Peus massa avall (molesta el genoll).', 'Rebotar a baix.']),
  'lib-extensio-quadriceps': t('Quàdriceps', ['Eix de la màquina a l’altura del genoll.', 'Estira la cama i aguanta 1 segon.', 'Baixa lentament.'], ['Fer-ho a colps.', 'Alçar el cul del seient.']),
  'lib-bulgar': t('Quàdriceps i glutis', ['Peu de darrere sobre un banc.', 'Baixa recte fins que el genoll de darrere quasi toque.', 'Empeny amb el peu de davant.', 'Genoll delicat (menisc): baixa només fins on no notes molèstia dins del genoll; amb el temps guanyaràs recorregut.'], ['Peu de davant massa a prop.', 'Perdre l’equilibri per anar ràpid.']),
  'lib-pujades-calaix': t('Quàdriceps i glutis', ['Peu sencer sobre el calaix.', 'Puja empenyent amb la cama de dalt, sense impuls de la de baix.', 'Baixa controlat.'], ['Saltar amb la cama de baix.', 'Calaix massa alt.']),
  'lib-hip-thrust': t('Glutis', ['Part alta de l’esquena en el banc, barra al maluc (amb coixí).', 'Puja el maluc fins a quedar recte de genolls a muscles.', 'Apreta glutis 1 segon a dalt.'], ['Arquejar les lumbars a dalt.', 'Peus massa lluny o massa a prop.']),
  'lib-pont-glutis': t('Glutis', ['Gitat, genolls flexionats i peus a terra.', 'Puja el maluc apretant glutis.', 'Baixa sense descansar a terra.'], ['Empènyer amb les lumbars.', 'Fer-ho ràpid.']),
  'lib-hiperextensions': t('Lumbars, glutis i isquiotibials', ['Coixí a l’altura del maluc.', 'Baixa amb l’esquena recta.', 'Puja fins a quedar en línia, sense passar-te.'], ['Hiperextendre l’esquena a dalt.', 'Fer-ho a colps.']),
  'lib-abductors': t('Glutis (part lateral)', ['Esquena recolzada.', 'Obri les cames controlant.', 'Torna a poc a poc.'], ['Deixar que el pes torne de colp.', 'Massa pes i recorregut curt.']),
  'lib-adductors': t('Adductors (part interna de la cuixa)', ['Comença amb un estirament còmode.', 'Tanca les cames controlant.', 'Torna a poc a poc.'], ['Obrir massa a l’inici.', 'Fer-ho a colps.']),
  'lib-bessons-dret': t('Bessons', ['Punta del peu a la plataforma.', 'Baixa el taló del tot i puja al màxim.', 'Aguanta 1 segon a dalt i a baix.'], ['Rebots.', 'Doblegar els genolls.']),
  'lib-bessons-assegut': t('Soli (part baixa del panxell)', ['Genolls a 90° sota el coixí.', 'Baixa i puja els talons tot el recorregut.', 'Pausa a baix.'], ['Recorregut curt.', 'Massa velocitat.']),

  // ---------- Biblioteca: braços ----------
  'lib-curl-barra': t('Bíceps', ['Colzes al costat del cos.', 'Puja sense balancejar.', 'Baixa en 2–3 segons.'], ['Fer impuls amb l’esquena.', 'Avançar els colzes.']),
  'lib-curl-martell': t('Braquial, bíceps i avantbraç', ['Palmells mirant-se.', 'Puja sense moure els colzes.', 'Baixa controlat.'], ['Balancejar.', 'Mitges repeticions.']),
  'lib-curl-politja': t('Bíceps', ['Colzes fixos al costat.', 'Puja i apreta a dalt.', 'Baixa sense deixar que la politja et tire.'], ['Inclinar-se arrere.', 'Moure els colzes.']),
  'lib-curl-inclinat': t('Bíceps (cap llarg)', ['Banc a 45–60°, braços penjant.', 'Puja sense avançar els colzes.', 'Baixa fins a estirar del tot.'], ['Separar l’esquena del banc.', 'Massa pes.']),
  'lib-press-frances': t('Tríceps', ['Colzes apuntant al sostre i fixos.', 'Baixa la barra cap al front o darrere del cap.', 'Estira els braços.'], ['Obrir els colzes.', 'Moure els braços.']),
  'lib-triceps-cap': t('Tríceps (cap llarg)', ['Colzes a prop del cap.', 'Baixa la manuella o la corda darrere del cap.', 'Estira del tot.'], ['Obrir els colzes.', 'Arquejar l’esquena.']),
  'lib-fons-banc': t('Tríceps', ['Mans al banc, cul a prop.', 'Baixa fins que els colzes facen 90°.', 'Puja estirant els braços.'], ['Baixar massa.', 'Separar-se del banc.']),
  'lib-triceps-corda': t('Tríceps', ['Colzes pegats al cos.', 'Estira i separa la corda a baix.', 'Torna fins a 90°.'], ['Moure els colzes.', 'Inclinar-se per a ajudar.']),

  // ---------- Biblioteca: abdomen ----------
  'lib-crunch': t('Abdomen', ['Mans al pit o darrere del cap sense tirar.', 'Enrotlla el tronc separant els omòplats del terra.', 'Baixa a poc a poc.'], ['Tirar del coll.', 'Fer-ho ràpid.']),
  'lib-planxa-lateral': t('Oblics i estabilitat', ['Colze davall del muscle.', 'Cos recte i maluc alt.', 'Respira sense perdre la posició.'], ['Deixar caure el maluc.', 'Girar el tronc.']),
  'lib-roda': t('Abdomen (molt exigent)', ['Comença de genolls.', 'Avança amb l’abdomen tens i l’esquena una mica arredonida.', 'Torna tirant amb l’abdomen.'], ['Arquejar les lumbars.', 'Anar més lluny del que pots controlar.']),
  'lib-pallof': t('Abdomen i oblics (anti-rotació)', ['De costat a la politja, mans al pit.', 'Estira els braços sense deixar que el cos gire.', 'Aguanta 2 segons i torna.'], ['Girar el tronc.', 'Massa pes.']),
  'lib-dead-bug': t('Abdomen profund', ['Gitat, braços al sostre i genolls a 90°.', 'Estira un braç i la cama contrària sense separar les lumbars del terra.', 'Alterna a poc a poc.'], ['Arquejar l’esquena.', 'Anar massa ràpid.']),
};

export function techniqueOf(id: string): Technique | undefined {
  return TECHNIQUE[id];
}
