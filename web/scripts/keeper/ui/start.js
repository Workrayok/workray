// Starts the Keeper's interface in the journey: the status indicator beside the box where the person writes, and
// the first reading of the Keeper's state. A page without the indicator's place does not load the Keeper at all.

import { startKeeper } from './core.js';
import { mountKeeperStatus } from './status.js';

/** The id of the indicator's place in the page (recorrido.html). */
const STATUS_ID = 'keeper-status';

/**
 * Mounts the status indicator and starts following the Keeper. Nothing here touches the network: the core only
 * looks at what this browser offers and at the permission the person already gave.
 * @returns {void}
 */
export function startKeeperUi() {
  const host = document.getElementById(STATUS_ID);
  if (!host) {
    return;
  }
  mountKeeperStatus(host);
  void startKeeper();
}
