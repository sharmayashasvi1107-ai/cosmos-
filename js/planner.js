import { createPaperStudio } from './paper-studio.js';

export function createPlannerController({ onBackToCosmos, onNotify }) {
  return createPaperStudio({
    containerId: 'planner-view',
    storageKey: 'cosmic_terminal_planner_pages_v1',
    title: 'Daily Planner',
    eyebrow: 'SPHERE 05 // PENCIL & TYPED PLANNER',
    defaultTemplate: 'minimal-planner',
    accentColor: 'rgba(244, 114, 182, 0.9)',
    onBackToCosmos,
    onNotify,
  });
}
