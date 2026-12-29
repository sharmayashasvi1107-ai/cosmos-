import { createPaperStudio } from './paper-studio.js';

export function createJournalController({ onBackToCosmos, onNotify }) {
  return createPaperStudio({
    containerId: 'journal-view',
    storageKey: 'cosmic_terminal_journal_pages_v1',
    title: 'Journal',
    eyebrow: 'SPHERE 06 // HANDWRITTEN & TYPED DIARY',
    defaultTemplate: 'mood-gratitude',
    accentColor: 'rgba(253, 230, 138, 0.9)',
    moodOptions: ['Calm', 'Focused', 'Grateful', 'Energized', 'Reflective'],
    onBackToCosmos,
    onNotify,
  });
}
