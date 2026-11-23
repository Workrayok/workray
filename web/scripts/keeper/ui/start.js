// Starts the Keeper's interface in the journey: the choice of where the AI works, above the box where the person
// writes; the status indicator below it; the button that reads a photo of a CV or a job offer, in the box; and the
// first reading of the Keeper's state. A page without the indicator's
// place does not load the Keeper at all.

import { choiceIsOpen, mountKeeperChoice } from './choice.js';
import { startKeeper } from './core.js';
import { mountPhotoButton } from './photo.js';
import { mountKeeperStatus } from './status.js';

/** The ids of the indicator's place and of the choice's place in the page (recorrido.html). */
const STATUS_ID = 'keeper-status';
const CHOICE_ID = 'keeper-choice';

/**
 * Mounts the choice and the status indicator, and starts following the Keeper. Nothing here touches the network: the core only
 * looks at what this browser offers and at the permission the person already gave.
 * @returns {void}
 */
export function startKeeperUi() {
  const host = document.getElementById(STATUS_ID);
  if (!host) {
    return;
  }
  const choiceHost = document.getElementById(CHOICE_ID);
  if (choiceHost) {
    mountKeeperChoice(choiceHost);
    mountKeeperStatus(host, { besideChoice: choiceIsOpen });
  } else {
    mountKeeperStatus(host);
  }
  mountPhotoButton();
  void startKeeper();
}
