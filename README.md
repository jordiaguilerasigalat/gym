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
- **Mode pressa** (retalla 1 sèrie dels exercicis 5 i 6) i **setmana de descàrrega** (2 sèries).
- **Molèstia**: marca un exercici amb dolor i t’avisarà el pròxim dia.
- **Historial** de sessions amb volum, 1RM estimat i **rècords nous**.
- **Cos i hàbits**: pes en dejú amb mitjana de 7 dies i ritme setmanal, cintura (dies 1, 15 i 29), passos i son, revisió automàtica del dia 15 (ajust de calories) i dieta amb macros i menú base.
- **Editor del pla** (Pla → Editar): afegir exercicis (biblioteca de més de 40 o un de nou), llevar-los, canviar-los per altres, ordenar-los i ajustar sèries, repeticions, descans i increment de pes. Es pot tornar al pla original.
- **Ajustos**: noms dels dies, dies que vas al gimnàs (la rotació A → B → C no es perd si canvies de dia), avisos del descans, recordatoris al calendari del mòbil (entrenament, pesar-se, cintura), còpia de seguretat i exportació a CSV.
- **Progrés**: gràfica de cada exercici (1RM estimat, pes màxim, volum, reps), rècords personals, calendari d'entrenaments, ratxa de setmanes amb 3 sessions i sèries per grup muscular de la setmana.
- **Imatges dels exercicis**: cada exercici del pla i de la biblioteca mostra la posició d'inici i de final (alternen soles; toca la imatge per a parar-la). Imatges de [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), de domini públic (Unlicense).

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
  app/            Pantalles (Expo Router)
    index.tsx       Inici: què toca hui
    entrenament.tsx Sessió en marxa
    historial/      Llista i detall de sessions
    pla.tsx         El pla complet
  data/
    plan.ts         Exercicis i regles del pla (editable)
    store.tsx       Dades guardades al mòbil
  logic/
    progression.ts  Doble progressió, 1RM i rècords
```

Per a canviar exercicis, pesos inicials o rangs, edita `src/data/plan.ts`.

