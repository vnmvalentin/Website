// ZuRoyallion.jsx — Royallion lag zuerst unter /clash/royallion; seit Dez. 2026 ist es ein eigenes Spiel unter
// /royallion. Alte Links führen dorthin, die Sprache in der Adresse (?lang=en) bleibt erhalten.
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

export default function ZuRoyallion() {
  const { search } = useLocation();
  return <Navigate to={`/royallion${search}`} replace />;
}
