// The full screen while playing (M41): what must outlive a render or a hash change but is not shown, so not in the store.

export const fullScreen: { pushed: boolean; leaving: boolean; focusNext: "board" | "button" | null } = {
  /** The full screen got its own history entry (button, F), so leaving it goes back instead of replacing the entry. */
  pushed: false,
  /** Leaving is under way (until the hash change arrives); the browser's fullscreenchange must not repeat it. */
  leaving: false,
  /** After switching the full screen: where the keyboard focus goes once rendered. */
  focusNext: null,
};
