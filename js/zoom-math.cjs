'use strict';

function clampPosition(value, stopCount) {
  return Math.max(0, Math.min(stopCount - 1, value));
}

function interpolateStops(stops, position) {
  const p = clampPosition(position, stops.length);
  const lower = Math.floor(p);
  const upper = Math.ceil(p);
  const mix = p - lower;
  return stops[lower] + (stops[upper] - stops[lower]) * mix;
}

function scaleBetween(stops, origin, position) {
  return interpolateStops(stops, position) / interpolateStops(stops, origin);
}

const api = { clampPosition, interpolateStops, scaleBetween };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.LivingListsZoom = api;
