// Move icons: our own line drawings, picked by what the move does. Used by the HUD slots and the fighter screen.
const PATHS = {
  thrust: 'M4 20 18 6M13 5l7-1-1 7M3 13l4-3M11 21l3-4',
  slash: 'M4 19C13 18 19 12 20 3c1 11-5 18-16 16ZM3 11c5-1 8-4 9-8',
  hurricane: 'M12 12c0-3 5-3 5 1s-6 6-10 3-3-10 2-12 11 1 12 6M12 12c-1 1-2 0-2-1',
  meteorite: 'M12 2v9M8 7l4 5 4-5M3 15l5 1M21 15l-5 1M5 21l4-3 3 3 3-3 4 3',
  combo: 'M3 7c6 0 12 3 15 9M6 3c7 1 12 5 14 11M3 13c4 0 8 2 10 7',
  parry: 'M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6ZM8 16l8-8',
  form: 'M12 3c1 5 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 3 3 3 0-3-1-4 0-7Z',
  dodge: 'M3 8h8M3 12h5M3 16h8M13 6l6 6-6 6',
};
export const icon = (id) => (PATHS[id] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[id]}"/></svg>` : '');
