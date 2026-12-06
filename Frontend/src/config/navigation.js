// Zentrale Navigations-Struktur — wird von Header, Mobile-Menü und den
// Kategorie-Seiten gemeinsam benutzt. Neue Unterseiten nur hier eintragen.
// nurSuche: true — nicht auf der Übersicht und nicht im Handy-Menü, nur in der Suche (Strg+K).
// ausgeblendet: true — steht nirgends mehr (Übersicht, Menü, Suche, Startseite), die Adresse funktioniert weiter. Für
// Spiele, die erst mal eingestellt sind; zum Zurückholen das Merkmal löschen.
import {
  Gamepad2,
  Swords,
  Sprout,
  Users,
  Vote,
  Gift,
  Crown,
  Dices,
  Skull,
  TrendingUp,
  Wrench,
  Trophy,
  BarChart3,
  Grid3x3,
  Music,
  Bot,
  Mail,
  MessageSquare,
  MessagesSquare,
  Disc,
  Flag,
  Volleyball,
  Goal,
  Flame,
  Flashlight,
  PersonStanding,
  HelpCircle,
  Orbit,
} from "lucide-react";
import { InstagramGlyph } from "../components/BrandGlyphs";
// Kleine Symbolbilder (thumb) — Clash-Royale-Grafiken NUR für Clash-Royale-Seiten, der Rest aus public/media/icons
import crCrownImg from "../assets/clashRoyale/ui/crown.webp";
import crTrophyImg from "../assets/clashRoyale/ui/trophy.webp";
import crKingImg from "../assets/clashRoyale/ui/king_blue.webp";
import crSkullImg from "../assets/clashRoyale/modes/sudden_death.webp";
import crQuestionImg from "../assets/clashRoyale/ui/question.webp";
import crSwordImg from "../assets/clashRoyale/ui/sword.webp";
import crTvImg from "../assets/clashRoyale/ui/tv.webp";
import crScrollImg from "../assets/clashRoyale/ui/icon_daily_task_scroll_opened.webp";
import crSearchImg from "../assets/clashRoyale/ui/search.webp";
import crEyeImg from "../assets/clashRoyale/ui/eye.webp";
import crPotionImg from "../assets/clashRoyale/ui/card_boost_potion.webp";

// Vorschaubilder der Unterseiten (Startseite, Türen, Übersichtsseiten) — erzeugt mit scripts/vorschaubilder.cjs
// fit: "cover" füllt die Karte (Spiele, Seiten), "contain" zeigt das ganze Bild (Overlays sind kleine Ausschnitte)
// thumb: kleines Symbolbild (Startseite, Schnell weiter) — erzeugt mit scripts/vorschaubilder.cjs icons
const icon = (id) => `/media/icons/${id}.webp`;
const preview = (id, fit = "cover") => ({ src: `/media/previews/${id}.webp`, fit });

// Alle Einträge samt ausgeblendeten — nur für Stellen, die zu alten Spielständen ein Bild brauchen (Visitenkarte)
export const NAV_ALLE = [
  {
    key: "fun",
    label: "Fun",
    thumb: icon("blobby"),
    to: "/fun",
    icon: Gamepad2,
    tagline: "Spiele & Zeitvertreib",
    description: "Browser-Spiele für dich und deine Freunde — direkt spielbar, ohne Download.",
    links: [
      {
        label: "adVentures",
        to: "/adventures",
        id: "adventures",
        thumb: icon("adventures"),
        previews: [preview("adventures")],
        icon: Swords,
        description: "Horde-Roguelite in 3D: Deine Waffen feuern von selbst, tausende Gegner fallen pro Lauf — fünf Welten bis zum Drachen.",
      },
      {
        label: "Virtual Farm",
        to: "/garden",
        id: "garden",
        thumb: "/garden-assets/animals/huhn/1.png",
        previews: [preview("garden"), preview("garden-2")],
        icon: Sprout,
        description: "Deine eigene Farm: Pflanzen setzen, ernten und ausbauen.",
      },
      {
        // Nachfolger von Connect 4 (17.11.2026); /connect4 leitet hierher weiter
        label: "Spieleabend",
        to: "/spieleabend",
        id: "spieleabend",
        thumb: icon("connect4"),
        previews: [preview("spieleabend")],
        icon: Disc,
        description: "Ein Zimmer mit Tisch: Freunde per Link einladen, als Blob herumlaufen und 4 gewinnt, Mensch ärgere dich nicht oder Zeichen-Hochstapler spielen.",
      },
      {
        // seit 22.11.2026: großer Saal mit Tanzfläche und DJ-Pult (pages/Partykeller)
        label: "Partykeller",
        to: "/partykeller",
        id: "partykeller",
        thumb: icon("connect4"),
        previews: [preview("partykeller")],
        icon: Disc,
        description: "Ein Saal mit Tanzfläche, Bar und DJ-Pult: bis zu 16 Leute per Link einladen, YouTube-Videos für alle starten, Licht und Nebel einstellen.",
      },
      {
        // Die Sperre ist gefallen: Grund war nicht der Spielcode, sondern der alte Host, der
        // die VM bis 245 ms einfror. Auf der neuen Maschine misst loopProbe.js 1,2 ms typisch
        // und null Blockaden > 40 ms. `locked`/`lockedNote` bleiben in Layout/CategoryPage
        // unterstützt, falls wieder einmal ein Punkt still gelegt werden muss.
        label: "Blobby Volley",
        to: "/blobby",
        id: "blobby",
        ausgeblendet: true, // erst mal eingestellt (4.12.2026), Blobby 3D bleibt
        thumb: icon("blobby"),
        previews: [preview("blobby"), preview("blobby-2")],
        icon: Volleyball,
        description: "Strandvolleyball im Browser — 1v1 oder 2v2, mit Powerups. Link teilen und spielen.",
      },
      {
        // Seit dem 18.11.2026 ein eigenes Spiel (vorher das Spielfeld „Ego 3D“ in Blobby Volley)
        label: "Blobby 3D",
        to: "/blobby-3d",
        id: "blobby-3d",
        thumb: icon("blobby"),
        previews: [preview("blobby-3d"), preview("blobby-3d-2")],
        icon: Volleyball,
        description: "Volleyball in 3D mit Blick von hinter deinem Blob: mit der Maus zielen, per Klick schlagen — mit deinem eigenen Blob. 1v1 oder 2v2 per Link.",
      },
      {
        label: "Seed Runners",
        to: "/seed-runners",
        id: "seed-runners",
        ausgeblendet: true, // erst mal eingestellt (4.12.2026)
        thumb: icon("seed-runners"),
        previews: [preview("seed-runners")],
        icon: Flag,
        description: "Speedrun-Rennen im Browser: alle laufen dasselbe Zufallslevel, wer zuerst im Ziel ist, gewinnt.",
      },
      {
        label: "Sacrifice & Sigils",
        to: "/sacrifice-and-sigils",
        id: "sacrifice-and-sigils",
        ausgeblendet: true, // erst mal eingestellt (4.12.2026)
        thumb: "/media/cards/bestien_grauwolf.webp",
        previews: [preview("sacrifice-and-sigils")],
        icon: Flame,
        description: "Düsteres 1v1-Kartenspiel: draften, opfern, die Waage neigen. Online oder gegen die KI.",
      },
      {
        label: "Flick Soccer",
        to: "/flick-soccer",
        id: "flick-soccer",
        thumb: icon("flick-soccer"),
        previews: [preview("flick-soccer")],
        icon: Goal,
        description: "Scheiben-Fußball Zug um Zug: Formation wählen, Kronkorken zurückziehen und abschießen. Gegen die KI, zu zweit oder online.",
      },
      {
        label: "Worldflip",
        to: "/worldflip",
        id: "worldflip",
        thumb: icon("worldflip"),
        previews: [preview("worldflip")],
        icon: Orbit,
        description: "3D-Kartenspiel: Karten ablegen, während vier Welten um den Tisch kippen und ausbrechen. Gegen Bots, online zu viert oder 2 gegen 2.",
      },
      {
        label: "Lights Out",
        to: "/lights-out",
        id: "lights-out",
        thumb: icon("lights-out"),
        previews: [preview("lights-out"), preview("lights-out-2")],
        icon: Flashlight,
        description: "Horror in vier Ebenen: Wald, Anstalt, Keller, Garten. Mit der Taschenlampe haushalten, Rätsel lösen und vier Monstern entkommen — allein oder im Koop mit bis zu vier Leuten.",
      },
    ],
  },
  {
    key: "community",
    label: "Community",
    thumb: icon("giveaways"),
    to: "/community",
    icon: Users,
    tagline: "Mitmachen & Abstauben",
    description: "Alles, wo die Community mitentscheidet oder gewinnen kann.",
    links: [
      {
        label: "Abstimmungen",
        to: "/Abstimmungen",
        id: "abstimmungen",
        thumb: icon("abstimmungen"),
        previews: [preview("abstimmungen")],
        icon: Vote,
        description: "Stimme bei aktuellen Fragen ab und bestimme mit.",
      },
      {
        label: "Giveaways",
        to: "/Giveaways",
        id: "giveaways",
        thumb: icon("giveaways"),
        previews: [preview("giveaways")],
        icon: Gift,
        description: "Aktuelle Verlosungen — mitmachen lohnt sich.",
      },
      {
        label: "Dein Blob",
        to: "/tanzfigur",
        id: "tanzfigur",
        previews: [preview("tanzfigur"), preview("tanzfigur-2")],
        icon: PersonStanding,
        description: "Zieh deinen Blob an — er tanzt beim Stream-Start auf der Tanzfläche mit.",
      },
    ],
  },
  {
    key: "clash-royale",
    label: "Clash Royale",
    // Tür der Startseite: der König ist sofort als Clash Royale erkennbar (die Krone trägt der Eintrag Mini Games)
    thumb: crKingImg,
    // Übersicht im Aufbau der anderen Bereiche (seit 20.11.2026); /clash bleibt die Stats-Seite
    to: "/clash-menue",
    icon: Crown,
    tagline: "Challenges & Formate",
    description: "Alle Clash-Royale-Formate vom Stream an einem Ort.",
    // seoTitle/seoDescription/keywords gehen nur in die Meta-Tags (siehe CategoryPage) —
    // sichtbar bleibt die kurze description oben.
    seoTitle: "Clash Royale Minigames, Nuzlocke & Overlays",
    seoDescription:
      "Alle Clash-Royale-Formate an einem Ort: Multiplayer-Minigames für 2–8 Spieler im Browser, die Nuzlocke-Challenge und ein kostenloses Win-Tracker-Overlay für OBS mit Liga, Medaillen und Tagesstatistik.",
    keywords:
      "Clash Royale Minigames, Clash Royale Nuzlocke, Clash Royale Overlay, Clash Royale Draft, Clash Royale Browserspiel, Clash Royale Stream",
    links: [
      // Stats-Seiten (pages/ClashRoyale/scout/): Spieler, Clans, Ranglisten, Karten, Meta
      {
        label: "Spieler-Stats",
        to: "/clash",
        id: "cr-stats",
        thumb: crKingImg,
        icon: TrendingUp,
        description: "Profil mit Ranked-Deck, Kämpfen, Sammlung und Aufwert-Rechner — dazu Clans.",
      },
      {
        label: "Ranglisten & Decks",
        to: "/clash/ranglisten",
        id: "cr-rankings",
        nurSuche: true,
        thumb: crTrophyImg,
        icon: Crown,
        description: "Die besten Spieler und Clans und die Decks, die sie spielen.",
      },
      {
        label: "Mini Games",
        to: "/clash-royale",
        id: "cr-minigames",
        thumb: crCrownImg,
        previews: [preview("cr-minigames")],
        icon: Dices,
        description: "Bingo Royale, Elixier Auktion, Snake Royale und mehr.",
      },
      // Tagesspiel rund um Clash Royale, eigene Seite seit Dez. 2026 (vorher Kachel unter Daily Games; kurz unter
      // „Spiele“, der Nutzer will es unter Clash Royale)
      {
        label: "Royallion",
        to: "/royallion",
        id: "royallion",
        thumb: crTrophyImg,
        icon: Trophy,
        description: "Tagesspiel rund um Clash Royale: fünf Fragen, nenne die Antwort, an die sonst kaum einer denkt. Je seltener sie ist, desto höher klettert sie die Trophäenstraße hinauf.",
      },
      {
        label: "Nuzlocke",
        to: "/nuzlocke",
        id: "nuzlocke",
        thumb: crSkullImg,
        previews: [preview("nuzlocke")],
        icon: Skull,
        description: "Die Nuzlocke-Challenge: Verlorene Karten sind weg.",
      },
      {
        label: "Win Tracker Overlay",
        to: "/clash-royale/win-tracker",
        id: "win-tracker",
        thumb: crTrophyImg,
        previews: [preview("win-tracker", "contain")],
        icon: TrendingUp,
        description: "OBS-Overlay mit Liga, Trophäen, Tagesstatistik und den letzten Matches.",
      },
      // Chat-Quiz-Overlay für Streamer (pages/ClashRoyale/clash/ViewerGamesPage.jsx)
      {
        label: "Viewer Games",
        to: "/clash/viewer-games",
        id: "cr-viewer-games",
        thumb: crTvImg,
        icon: TrendingUp,
        description: "Chat-Quiz als OBS-Overlay: dein Chat errät Karten mit !tipp.",
      },
      // Alle Kartenrätsel als eine Kachel (Nutzerwunsch 20.11.2026): führt auf die eigene Seite /clash/daily
      // (pages/ClashRoyale/clash/DailyGamesPage.jsx) mit Tagesrunde und allen Rätseln. Die einzelnen Rätsel darunter stehen
      // nur noch in der Suche (nurSuche).
      {
        label: "Daily Games",
        to: "/clash/daily",
        id: "cr-daily",
        thumb: crScrollImg,
        icon: HelpCircle,
        description: "Jeden Tag neue Kartenrätsel: Karten-Wordle, Kartenraten, Wer bin ich?, Stats-Duell, Zoom-, Pixel- und Farb-Raten.",
      },
      // Kartenrätsel (pages/ClashRoyale/clash/) — allein spielbar, mit Tageskarte
      {
        label: "Karten-Wordle",
        to: "/clash/wordle",
        id: "cr-wordle",
        nurSuche: true,
        thumb: crScrollImg,
        icon: HelpCircle,
        description: "Rate die Karte des Tages — jede Eigenschaft zeigt, wie nah du dran bist.",
      },
      {
        label: "Kartenraten",
        to: "/clash/kartenraten",
        id: "cr-kartenraten",
        nurSuche: true,
        thumb: crQuestionImg,
        icon: HelpCircle,
        description: "24 Karten, ein Hinweis pro Runde — klapp aus, was es nicht sein kann.",
      },
      {
        label: "Wer bin ich?",
        to: "/clash/wer-bin-ich",
        id: "cr-wer-bin-ich",
        nurSuche: true,
        thumb: crKingImg,
        icon: HelpCircle,
        description: "Das Klappbrett-Spiel zu zweit mit Clash-Royale-Karten.",
      },
      {
        label: "Stats-Duell",
        to: "/clash/stats-duell",
        id: "cr-stats-duell",
        nurSuche: true,
        thumb: crSwordImg,
        icon: TrendingUp,
        description: "Höher oder tiefer mit echten Kampfwerten: Leben, Schaden, Tempo, Reichweite.",
      },
      {
        label: "Zoom-Raten",
        to: "/clash/zoom",
        id: "cr-zoom",
        nurSuche: true,
        thumb: crSearchImg,
        icon: HelpCircle,
        description: "Erkennst du die Karte an einem winzigen, stark vergrößerten Ausschnitt?",
      },
      {
        label: "Pixel-Raten",
        to: "/clash/pixel",
        id: "cr-pixel",
        nurSuche: true,
        thumb: crEyeImg,
        icon: HelpCircle,
        description: "Die Karte ist extrem verpixelt — alle zwei Versuche wird sie schärfer.",
      },
      {
        label: "Farb-Raten",
        to: "/clash/farbe",
        id: "cr-farbe",
        nurSuche: true,
        thumb: crPotionImg,
        icon: HelpCircle,
        description: "Der Karte fehlt eine Farbe — misch sie mit drei Reglern aus dem Gedächtnis nach.",
      },
    ],
  },
  {
    key: "tools",
    label: "Streamer-Tools",
    thumb: icon("streamer"),
    to: "/tools",
    icon: Wrench,
    tagline: "Kostenlose Tools für Streamer",
    description: "Overlays, Bots und Helfer — kostenlos nutzbar für jeden Streamer.",
    links: [
      {
        label: "Win-Challenge Overlay",
        to: "/WinChallenge-Overlay",
        id: "win-challenge",
        thumb: icon("win-challenge"),
        previews: [preview("win-challenge", "contain")],
        icon: Trophy,
        description: "Individuelles OBS-Overlay mit Timer, Zählern und Chat-Befehlen.",
      },
      {
        label: "Twitch-Overlay-Tools",
        to: "/twitch-tools",
        id: "twitch-tools",
        thumb: icon("twitch-tools"),
        previews: [preview("twitch-poll", "contain"), preview("twitch-prediction", "contain"), preview("twitch-goal", "contain"), preview("twitch-stats", "contain")],
        icon: BarChart3,
        description: "Umfragen, Vorhersagen, Ziele und Stream-Statistik als OBS-Overlay.",
      },
      {
        label: "Bingo-Card Generator",
        to: "/Bingo",
        id: "bingo",
        thumb: icon("bingo"),
        previews: [preview("bingo")],
        icon: Grid3x3,
        description: "Erstelle Bingo-Karten für deinen Stream — inklusive Overlay.",
      },
      {
        label: "YTM Songrequest (Bot)",
        to: "/tutorial/ytm-bot",
        id: "ytm-bot",
        thumb: icon("ytm-bot"),
        previews: [{ src: "/media/vorschau_ytmbot.png", fit: "cover" }],
        icon: Music,
        description: "Songrequests über YouTube Music — Anleitung & Setup.",
      },
      {
        label: "Discord-Bot",
        to: "/discord-bot",
        id: "discord-bot",
        thumb: icon("discord-bot"),
        previews: [preview("discord-bot")],
        icon: Bot,
        description: "Der Bot für deinen Server: Rollen, Tickets, Live-Pings u.v.m.",
      },
    ],
  },
  {
    key: "contact",
    label: "Contact",
    to: "/contact",
    icon: Mail,
    tagline: "Sag Hallo",
    description: "Fragen, Ideen oder einfach quatschen? Hier erreichst du mich.",
    links: [
      {
        label: "Discord",
        href: "https://discord.gg/ecRJSx2R6x",
        icon: MessagesSquare,
        description: "Der Community-Server — der schnellste Weg zu mir.",
      },
      {
        label: "Instagram",
        href: "https://instagram.com/vnmvalentin",
        icon: InstagramGlyph,
        description: "Bilder & Stories abseits des Streams.",
      },
      {
        label: "Feedback",
        action: "feedback",
        icon: MessageSquare,
        description: "Direktes Feedback zur Website — Ideen und Bug-Reports.",
      },
    ],
  },
];

/** Die Seitenliste, wie sie überall gezeigt wird: ohne ausgeblendete Einträge */
export const NAV_CATEGORIES = NAV_ALLE.map((c) => ({ ...c, links: c.links.filter((l) => !l.ausgeblendet) }));

/** Alle Unterseiten mit Vorschau, flach (für Startseite und "Schnell weiter") — ohne noch nicht fertige */
export function showcaseLinks() {
  return NAV_CATEGORIES.flatMap((c) => c.links.filter((l) => l.id && l.to && !l.soon && !l.locked).map((l) => ({ ...l, category: c.key })));
}

export function getCategory(key) {
  return NAV_CATEGORIES.find((c) => c.key === key) || null;
}
