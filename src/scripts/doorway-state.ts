export type DoorwayState = { index: number; playing: boolean };
export type DoorwayEvent = { type: 'tick' } | { type: 'pick'; index: number } | { type: 'toggle' };

/** Decides which world is shown and whether it changes by itself. `count` is the number of worlds. */
export function reduce(state: DoorwayState, event: DoorwayEvent, count: number): DoorwayState {
  switch (event.type) {
    case 'tick':
      return state.playing ? { ...state, index: (state.index + 1) % count } : state;
    case 'pick':
      return { index: event.index, playing: false };
    case 'toggle':
      return { ...state, playing: !state.playing };
  }
}
