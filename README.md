# Gym

App mòbil (Android i iPhone) per a seguir el pla d’entrenament del gimnàs i controlar el progrés. Feta amb **Expo + React Native + TypeScript**. Les dades es guarden al mòbil, de manera que funciona sense connexió.

**Obri-la ací:** https://jordiaguilerasigalat.github.io/gym/

Per a tindre-la com una app: en Android (Chrome) menú ⋮ → *Afegeix a la pantalla d'inici*; en iPhone (Safari) botó compartir → *Afegeix a la pantalla d'inici*. S'actualitza sola cada vegada que es puja un canvi a `main`.

## Què fa

- **Pla del mes 1 carregat**: dies A, B i C amb exercicis, sèries, rangs, descansos, escalfaments i consells de tècnica.
- **Hui toca…**: l’app proposa el dia següent de la rotació A → B → C i mostra la setmana del bloc i el RIR objectiu.
- **Entrenament en directe**: targeta «Ara» amb l’exercici i la sèrie que toca; botons per a començar la sèrie (cronòmetre), marcar-la feta, repetir-la o saltar l’exercici. Cronòmetre total de la sessió amb pausa i temps de cada exercici.
- **Registre de l’entrenament**: pes × repeticions per sèrie, amb el que vas fer l’últim dia. En exercicis per temps (planxa) el cronòmetre apunta els segons.
- **Doble progressió automàtica**: si arribes al sostre del rang en totes les sèries, et proposa pujar pes (+2,5 kg barra/màquina, +1 kg per mà en manuelles) i tornar al mínim de repeticions. Si fas dos dies seguits per davall del mínim, et proposa baixar un 10 %.
- **Temporitzador de descans** automàtic en marcar cada sèrie: avís 10 s abans i en acabar (so, vibració o notificació, a triar), i compta el temps de més si et passes.
- **Quant de temps tens?** Tria 30, 45 o 60 min abans de començar: l’app retalla primer sèries dels accessoris, després els accessoris sencers i, si cal, deixa els principals en 2 sèries. Té en compte el teu ritme real de les últimes sessions. Durant l’entrenament diu quant falta i a quina hora acabes.
- **Setmana de descàrrega** (2 sèries).
- **Descans intel·ligent**: cada exercici té el seu descans (2–3 min els grans, 60–90 s els aïllats); si una sèrie costa molt (RIR 0–1) se’n sumen 30 s. En Ajustos es poden fer tots més curts o més llargs.
- **Molèstia**: marca un exercici amb dolor i t’avisarà el pròxim dia.
- **Historial** de sessions amb volum, 1RM estimat i **rècords nous**.
- **Cos i hàbits**: pes en dejú amb mitjana de 7 dies i ritme setmanal, cintura (dies 1, 15 i 29), passos i son, revisió automàtica del dia 15 (ajust de calories) i dieta amb macros i menú base.
- **Editor del pla** (Pla → Editar): afegir exercicis (biblioteca de més de 40 o un de nou), llevar-los, canviar-los per altres, ordenar-los i ajustar sèries, repeticions, descans i increment de pes. Es pot tornar al pla original.
- **Ajustos**: noms dels dies, dies que vas al gimnàs (la rotació A → B → C no es perd si canvies de dia), avisos del descans, recordatoris al calendari del mòbil (entrenament, pesar-se, cintura), còpia de seguretat i exportació a CSV.
- **Progrés**: gràfica de cada exercici (1RM estimat, pes màxim, volum, reps), rècords personals, calendari d'entrenaments, ratxa de setmanes amb 3 sessions i sèries per grup muscular de la setmana.
- **Imatges dels exercicis**: cada exercici del pla i de la biblioteca mostra la posició d'inici i de final (alternen soles; toca la imatge per a parar-la). Imatges de [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), de domini públic (Unlicense).

- **Esforç de cada sèrie (RIR)**: després de cada sèrie, un toc per a dir quantes repeticions més podies fer. Si et sobraven moltes, et proposa pujar el doble de pes.
- **Tipus de sèrie**: escalfament (E), descendent (D) i al fallo (F). L’escalfament no compta per als rècords, el volum ni la progressió.
- **Escalfament calculat**: als exercicis principals s’afigen soles sèries al 50 %, 70 % i 85 % del pes de treball.
- **Calculadora de discos**: et diu quins discos posar a cada costat de la barra (configurable en Ajustos segons el teu gimnàs).
- **Rècord en directe**: celebració quan superes el teu millor 1RM estimat durant la sessió.
- **Superseries**: enllaça dos exercicis (en la sessió o en el pla) i s’alternen sense descans entre ells.
- **Cada costat a part**: en gambades i altres exercicis d’una cama o braç, apunta esquerra i dreta.
- **Notes per exercici** que es recorden (seient, agarre…), **Desfer** l’última acció i **Ocupat? Canviar**: canvia un exercici per un altre del mateix múscul només per a hui.
- **Com es fa**: punts clau, errors típics i músculs de cada un dels 64 exercicis.
- **Escalfament i estiraments guiats** amb temporitzador per passos.
- **Blocs**: després del mes 1 ve el bloc 2 (volum: +1 sèrie als principals) i després s’alternen força i volum, cadascun amb setmana de descàrrega. L’app et proposa una descàrrega abans d’hora si la força s’estanca i ja vas al límit.
- **Resum de la setmana** (sessions, volum, rècords i pes) i gràfica **Força i pes** per a veure si la recomposició funciona. Les sèries per múscul es comparen amb l’objectiu de 10–20 a la setmana.
- **Mesures** de pit, braç, maluc i cuixa, **proteïna** del dia amb objectiu, menús alternatius i **llista de la compra**.
- **Fotos de progrés** (davant, perfil i esquena) guardades només al mòbil, amb comparació «abans i ara».
- **Aparença** clara, fosca o com el mòbil, i opció de lletra i botons grans durant l’entrenament.
- **Plans de 3, 4 o 5 dies**: cos sencer, tors/cames o tors/cames/empènyer/estirar/cames, amb el volum setmanal per múscul. Els exercicis que ja feies continuen la seua progressió.
- **Setmana flexible**: si una setmana vas més o menys dies, la resta de la setmana es redissenya amb el que ja has fet (prioritza els principals i els músculs pendents).
- **Si perds sessions**: la rotació no salta cap dia, les setmanes amb poques sessions no fan avançar el bloc i, si tornes després de 15 dies o més, els pesos baixen un 10–20 %.
- **El teu camí**: blocs dels pròxims mesos amb dates que es mouen segons el compliment, i previsió de força, pes i cintura.
- **Repositori d’exercicis**: tots els exercicis amb cercador, filtres per múscul, fitxa amb fotos, com es fa, **mapa del cos** amb els músculs que treballa, botó **Veure vídeo** (cerca de YouTube) i què vas fer l’últim dia. Es poden crear **exercicis propis** amb foto feta amb el mòbil.
- **Rècords personals** de cada exercici (més pes, 1RM estimat, millor sèrie) i **resum de cada mes** (sessions, kg moguts, rècords, pes, cintura i activitats).
- **Altres activitats**: córrer, bicicleta, el·líptica, caminar o les que crees tu, amb cronòmetre o a mà, distància, ritme i calories aproximades.
- **Dreceres**: mantín premuda la icona de l’app (Android) per a començar l’entrenament o apuntar el pes directament.
- **Botó «‹ Arrere»** en totes les pantalles, encara que s’haja obert l’app directament en una d’elles.
- **Actualitzacions segures**: la versió nova es baixa sencera abans d’usar-se (s’aplica en obrir l’app o amb el botó «Actualitzar»). Si l’app no arranca en 10 s, apareix «Reparar», que la torna a baixar sense tocar les dades (també en Ajustos).
- **Protecció de les dades**: l’app demana al navegador que no esborre les dades, avisa si no s’han pogut guardar i recorda fer una còpia cada 2 setmanes (es pot guardar a Drive des del menú de compartir). També es poden copiar els entrenaments per a enganxar-los en Google Sheets.

## Publicació automàtica

El fitxer `.github/workflows/publica-web.yml` construeix la versió web (`npm run build:web`) i la publica en la branca `gh-pages` cada vegada que es puja un canvi a `main`. Quan es canvia el codi, la PWA instal·lada es renova sola en obrir-la.

## Provar-la amb Expo Go (opcional)

1. Instal·la **Expo Go** en el mòbil (Google Play o App Store).
2. En l’ordinador, amb [Node.js](https://nodejs.org) instal·lat:

   ```bash
   git clone https://github.com/jordiaguilerasigalat/gym.git
   cd gym
   npm install
   npx expo start
   ```

3. Escaneja el codi QR que apareix amb la càmera (iPhone) o amb Expo Go (Android). El mòbil i l’ordinador han d’estar en la mateixa wifi.

## Estructura

```
src/
  app/                Pantalles (Expo Router)
    index.tsx           Inici: què toca hui
    entrenament.tsx     Sessió en marxa
    historial/          Llista i detall de sessions
    progres/            Resum, gràfiques i rècords
    cos.tsx, fotos.tsx  Cos, hàbits, dieta i fotos
    pla.tsx, editar-pla.tsx
    exercicis/          Repositori d’exercicis, fitxa i exercicis propis
    records.tsx         Rècords personals
    activitats.tsx      Córrer, bici, el·líptica i altres
    cami.tsx            Evolució prevista
  components/workout/ Targeta «Ara», llista d’exercicis i preguntes de la sessió
  data/
    plan.ts             Exercicis i regles del pla (editable)
    technique.ts        Tècnica de cada exercici
    store.tsx           Dades guardades al mòbil
    migrate.ts          Conversió de dades de versions antigues
  logic/
    progression.ts      Doble progressió, 1RM i rècords
    blocks.ts           Blocs (volum / força) i descàrrega
    plates.ts           Discos i escalfament
    time.ts             Durada estimada, ajust al temps i descansos
    records.ts          Rècords i resum del mes
    week.ts             Redisseny de la setmana
    roadmap.ts          Blocs previstos i previsions
tests/                Proves de la lògica (npm test)
```

Abans de pujar canvis: `npm run lint`, `npm run typecheck` i `npm test` (també s’executen en publicar).

Per a canviar exercicis, pesos inicials o rangs, edita `src/data/plan.ts`.

