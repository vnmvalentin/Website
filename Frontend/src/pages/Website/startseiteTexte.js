// pages/Website/startseiteTexte.js — Texte der Startseite (Home.jsx), Deutsch und Englisch über den Sprachkern
// (i18n/core.js).
import { defineMessages } from "../../i18n/core.js";

export const STARTSEITE_TEXTE = defineMessages({
  de: {
    metaTitel: "Home",
    metaBeschreibung: "Die offizielle Website von vnmvalentin. Streaming, Tools und Community.",
    heroGruss: "Hi, ich bin Valentin.",
    heroTitel: "Ich baue Spiele und Stream-Werkzeuge. Alles hier kannst du sofort benutzen.",
    heroText: "Acht Spiele für dich und deine Freunde, dazu Overlays und Bots für deinen eigenen Stream. Kostenlos, ohne Download.",
    spieleEntdecken: "Spiel aussuchen",
    toolsFuerStreamer: "Ich streame selbst",
    heldBild: (spiel) => `${spiel} öffnen`,
    heldZettel: "Bis zu 16 Leute per Link",


    beliebt: "Am meisten besucht",
    featured: {
      garden: { titel: "Virtual Farm", text: "Deine eigene Farm: pflanzen, ernten und ausbauen." },
      "blobby-3d": { titel: "Blobby 3D", text: "Volleyball aus Sicht deines Blobs, 1v1 oder 2v2. Link teilen und spielen." },
      "cr-minigames": { titel: "Clash Royale Minigames", text: "Zehn Draft-Modi für 2–8 Spieler — mit Freunden oder dem Chat, ohne Anmeldung." },
      "win-tracker": { titel: "Win Tracker", text: "OBS-Overlay mit Liga, Trophäen, Deck und den letzten Matches. Aktualisiert sich von selbst." },
    },
    mehrVon: "Mehr von vnmvalentin",
    social: "Social Media",
    socialText: "Alle Kanäle auf einen Blick",
    setup: "Mein Setup",
    setupText: "Hardware & Streaming-Equipment",
    setupDialog: "Mein Streaming Setup",
    hardwareSuchen: "Hardware suchen",
    hardwarePlatzhalter: "Hardware suchen …",
    hardwareAnsehen: "Ansehen",
    keineHardware: "Keine Hardware gefunden.",

  },
  en: {
    metaTitel: "Home",
    metaBeschreibung: "The official website of vnmvalentin. Streaming, tools and community.",
    heroGruss: "Hi, I'm Valentin.",
    heroTitel: "I build games and stream tools. You can use everything here right away.",
    heroText: "Eight games for you and your friends, plus overlays and bots for your own stream. Free, no download.",
    spieleEntdecken: "Pick a game",
    toolsFuerStreamer: "I stream myself",
    heldBild: (spiel) => `Open ${spiel}`,
    heldZettel: "Up to 16 people, one link",


    beliebt: "Most visited",
    featured: {
      garden: { titel: "Virtual Farm", text: "Your own farm: plant, harvest and expand." },
      "blobby-3d": { titel: "Blobby 3D", text: "Volleyball from behind your blob, 1v1 or 2v2. Share the link and play." },
      "cr-minigames": { titel: "Clash Royale Minigames", text: "Ten draft modes for 2–8 players — with friends or your chat, no sign-in needed." },
      "win-tracker": { titel: "Win Tracker", text: "OBS overlay with league, trophies, deck and your latest matches. Updates on its own." },
    },
    mehrVon: "More from vnmvalentin",
    social: "Social media",
    socialText: "All channels at a glance",
    setup: "My setup",
    setupText: "Hardware & streaming gear",
    setupDialog: "My streaming setup",
    hardwareSuchen: "Search hardware",
    hardwarePlatzhalter: "Search hardware …",
    hardwareAnsehen: "View",
    keineHardware: "No hardware found.",

  },
});
