// useLegalLang.js — Sprache der Rechtsseiten: "de" oder "en". Wer eine andere Sprache gewählt hat (Spanisch), bekommt
// Englisch (pickLang in i18n/core.js). Eigene Datei, weil LegalPage.jsx nur Bauteile exportieren darf (Fast Refresh).
import { LEGAL_LANGS } from "../../config/legal";
import { useLanguage } from "../../i18n/language.js";

export function useLegalLang() {
  return useLanguage({ supported: LEGAL_LANGS }).lang;
}
