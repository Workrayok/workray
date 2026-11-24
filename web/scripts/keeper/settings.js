// What Remote Config can tune without a new release, and the in-code defaults that apply until a fetch succeeds and
// whenever the person has not allowed the cloud. Pure: the fetch itself is in firebase.js, the only file that touches
// the Firebase SDK.

import { DEFAULT_LIMITS } from './routing.js';

/**
 * What Remote Config can tune without a new release.
 * @typedef {{ cloudModel: string, cloudEnabled: boolean, deviceMaxChars: number }} Settings
 */

/** The Remote Config parameters and their in-code defaults: what applies until a fetch succeeds, and without consent. */
export const REMOTE_CONFIG_DEFAULTS = Object.freeze({
  keeper_cloud_model: 'gemini-3.5-flash-lite',
  keeper_cloud_enabled: true,
  keeper_device_max_chars: DEFAULT_LIMITS.deviceMaxChars,
});
/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
  cloudModel: REMOTE_CONFIG_DEFAULTS.keeper_cloud_model,
  cloudEnabled: REMOTE_CONFIG_DEFAULTS.keeper_cloud_enabled,
  deviceMaxChars: REMOTE_CONFIG_DEFAULTS.keeper_device_max_chars,
});
const MODEL_NAME = /^[a-z0-9][a-z0-9.-]{2,60}$/;
const MIN_DEVICE_CHARS = 1000;
const MAX_DEVICE_CHARS = 24_000;

/**
 * The settings in a Remote Config snapshot. A value that is missing or out of range falls back to its default, so a
 * mistake in the console cannot break the Keeper or point it at an arbitrary model name.
 * @param {(key: keyof typeof REMOTE_CONFIG_DEFAULTS) => { asString(): string, asBoolean(): boolean, asNumber(): number }} value
 * @returns {Settings}
 */
export function settingsFrom(value) {
  const cloudModel = value('keeper_cloud_model').asString().trim();
  const deviceMaxChars = value('keeper_device_max_chars').asNumber();
  return {
    cloudModel: MODEL_NAME.test(cloudModel) ? cloudModel : DEFAULT_SETTINGS.cloudModel,
    cloudEnabled: value('keeper_cloud_enabled').asBoolean(),
    deviceMaxChars:
      Number.isInteger(deviceMaxChars) && deviceMaxChars >= MIN_DEVICE_CHARS && deviceMaxChars <= MAX_DEVICE_CHARS
        ? deviceMaxChars
        : DEFAULT_SETTINGS.deviceMaxChars,
  };
}
