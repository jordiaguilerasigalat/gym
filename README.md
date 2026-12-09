# Gym

App mòbil (Android i iPhone) per a seguir el pla d’entrenament del gimnàs i controlar el progrés. Feta amb **Expo + React Native + TypeScript**. Les dades es guarden al mòbil, de manera que funciona sense connexió.

**Obri-la ací:** https://jordiaguilerasigalat.github.io/gym/

Per a tindre-la com una app: en Android (Chrome) menú ⋮ → *Afegeix a la pantalla d'inici*; en iPhone (Safari) botó compartir → *Afegeix a la pantalla d'inici*. S'actualitza sola cada vegada que es puja un canvi a `main`.

## Què fa

- **Pla del mes 1 carregat**: dies A, B i C amb exercicis, sèries, rangs, descansos, escalfaments i consells de tècnica.
- **Hui toca…**: l’app proposa el dia següent de la rotació A → B → C i mostra la setmana del bloc i el RIR objectiu.
- **Registre de l’entrenament**: pes × repeticions per sèrie, amb el que vas fer l’últim dia.
- **Doble progressió automàtica**: si arribes al sostre del rang en totes les sèries, et proposa pujar pes (+2,5 kg barra/màquina, +1 kg per mà en manuelles) i tornar al mínim de repeticions. Si fas dos dies seguits per davall del mínim, et proposa baixar un 10 %.
- **Temporitzador de descans** automàtic en marcar cada sèrie, amb vibració en acabar.
- **Mode pressa** (retalla 1 sèrie dels exercicis 5 i 6) i **setmana de descàrrega** (2 sèries).
- **Molèstia**: marca un exercici amb dolor i t’avisarà el pròxim dia.
- **Historial** de sessions amb volum, 1RM estimat i **rècords nous**.
- **Progrés**: gràfica de cada exercici (1RM estimat, pes màxim, volum, reps), rècords personals, calendari d'entrenaments, ratxa de setmanes amb 3 sessions i sèries per grup muscular de la setmana.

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

## Pròximes fases

- **Fase 3**: pes corporal (mitjana setmanal), cintura (dies 1, 15 i 29), revisió automàtica del dia 15, passos i son, i exportar a CSV.
