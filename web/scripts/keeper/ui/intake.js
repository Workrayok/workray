// What the journey's occupation step needs from the Keeper's intake, in one place: whether stories go through the
// Keeper or, in English without it, the journey asks for few words; the reading itself; and forgetting everything
// when the conversation starts again (the engine's questions as a conversation are in question.js).

import { forgetPhoto } from './photo.js';
import { forgetQuestions } from './question.js';
import { forgetSuggestions } from './tasks.js';
import { forgetStory } from './understood.js';

export { keeperAsksForFewWords, keeperReadsStories, understandStory, watchFewWords } from './understood.js';

/**
 * Forgets what the Keeper understood, said and proposed in this conversation: the card that was waiting for an answer,
 * the photo being read or waiting to be confirmed, the questions already said in its words, the tasks the person
 * mentioned and the tasks already proposed.
 * @returns {void}
 */
export function forgetIntake() {
  forgetStory();
  forgetPhoto();
  forgetQuestions();
  forgetSuggestions();
}
