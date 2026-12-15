import { describe, expect, it } from 'vitest';
import { PHRASE_CATEGORIES, PHRASEBOOK } from '../data/phrasebook';
import { CONVERSATION_SCENARIOS } from '../data/scenarios';

describe('Travel Phrasebook & Survival Mode Data', () => {
  it('populates all 9 phrasebook categories with unique IDs', () => {
    expect(PHRASE_CATEGORIES).toHaveLength(9);

    const ids = new Set<string>();
    for (const phrase of PHRASEBOOK) {
      expect(ids.has(phrase.id)).toBe(false);
      ids.add(phrase.id);
      expect(phrase.korean.trim().length).toBeGreaterThan(0);
      expect(phrase.romanization.trim().length).toBeGreaterThan(0);
      expect(phrase.english.trim().length).toBeGreaterThan(0);
    }

    for (const cat of PHRASE_CATEGORIES) {
      const count = PHRASEBOOK.filter((p) => p.category === cat.id).length;
      expect(count).toBeGreaterThanOrEqual(4);
    }
  });

  it('provides Survival Mode essential phrases', () => {
    const essentials = PHRASEBOOK.filter((p) => p.survivalEssential);
    expect(essentials.length).toBeGreaterThanOrEqual(10);
  });
});

describe('Conversation Simulator Scenarios', () => {
  it('includes all 5 travel scenarios with valid branching step graphs', () => {
    expect(CONVERSATION_SCENARIOS).toHaveLength(5);

    for (const scenario of CONVERSATION_SCENARIOS) {
      expect(scenario.steps[scenario.startStepId]).toBeDefined();

      let hasTerminalStep = false;
      for (const step of Object.values(scenario.steps)) {
        if (step.isEnd) {
          hasTerminalStep = true;
        } else {
          expect(step.choices?.length).toBeGreaterThanOrEqual(2);
          for (const choice of step.choices ?? []) {
            expect(choice.feedback.trim().length).toBeGreaterThan(0);
            expect(choice.nextStepId).toBeDefined();
            expect(scenario.steps[choice.nextStepId!]).toBeDefined();
          }
        }
      }
      expect(hasTerminalStep).toBe(true);
    }
  });
});
