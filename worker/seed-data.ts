// Sample data restored by the nightly reset. Kept free of imports so scripts/seed-sql.ts can load it directly.

export const STUDIOS: [name: string, country: string, founded: number][] = [
  ['Nintendo', 'Japan', 1889],
  ['Square Enix', 'Japan', 1975],
  ['FromSoftware', 'Japan', 1986],
  ['Game Freak', 'Japan', 1989],
  ['Supergiant Games', 'United States', 2009],
  ['ConcernedApe', 'United States', 2012],
  ['Maddy Makes Games', 'Canada', 2015],
  ['Team Cherry', 'Australia', 2014],
  ['Larian Studios', 'Belgium', 1996],
  ['Playground Games', 'United Kingdom', 2010],
  ['Mojang', 'Sweden', 2009],
  ['Valve', 'United States', 1996],
  ['ZA/UM', 'United Kingdom', 2009],
  ['Hazelight', 'Sweden', 2014],
  ['Enhance', 'Japan', 2014],
  ['Mobius Digital', 'United States', 2013],
  ['Motion Twin', 'France', 2001],
  ['Re-Logic', 'United States', 2011],
  ['CD Projekt Red', 'Poland', 2002],
  ['Santa Monica Studio', 'United States', 1999],
];

// [title, studio index, genre, year, platforms, summary]
export const GAMES: [string, number, string, number, string[], string][] = [
  ['The Legend of Zelda: Tears of the Kingdom', 0, 'Adventure', 2023, ['Switch'], 'Explore Hyrule from the sky islands to the depths, building anything you can imagine.'],
  ['Final Fantasy VII Remake', 1, 'RPG', 2020, ['PS5', 'PC'], 'Cloud and Avalanche fight the Shinra corporation in a reimagined Midgar.'],
  ['Elden Ring', 2, 'RPG', 2022, ['PS5', 'Xbox', 'PC'], 'A vast, dangerous open world full of bosses, secrets and hard choices.'],
  ['Mario Kart 8 Deluxe', 0, 'Racing', 2017, ['Switch'], 'Kart racing with items, gliders and dozens of tracks.'],
  ['Pokémon Scarlet', 3, 'RPG', 2022, ['Switch'], 'Catch and train Pokémon across the open Paldea region.'],
  ['Hades', 4, 'Roguelike', 2020, ['Switch', 'PS5', 'Xbox', 'PC'], 'Fight your way out of the underworld, one run at a time.'],
  ['Stardew Valley', 5, 'Simulation', 2016, ['Switch', 'PS5', 'Xbox', 'PC', 'Mobile'], 'Restore an old farm, make friends in town and explore the mines.'],
  ['Celeste', 6, 'Platformer', 2018, ['Switch', 'PS5', 'Xbox', 'PC'], 'Climb a mountain through hundreds of tight platforming screens.'],
  ['Hollow Knight', 7, 'Platformer', 2017, ['Switch', 'PS5', 'Xbox', 'PC'], 'A hand drawn underground kingdom of bugs, bosses and secrets.'],
  ["Baldur's Gate 3", 8, 'RPG', 2023, ['PS5', 'Xbox', 'PC'], 'A party based role playing game where nearly every choice matters.'],
  ['Forza Horizon 5', 9, 'Racing', 2021, ['Xbox', 'PC'], 'Open world racing festival across Mexico.'],
  ['Minecraft', 10, 'Sandbox', 2011, ['Switch', 'PS5', 'Xbox', 'PC', 'Mobile'], 'Mine, build and survive in a world made of blocks.'],
  ['Portal 2', 11, 'Puzzle', 2011, ['PC', 'Xbox'], 'Solve test chambers with a portal gun and a sarcastic AI.'],
  ['Disco Elysium', 12, 'RPG', 2019, ['PS5', 'Xbox', 'PC', 'Switch'], 'A detective role playing game where your thoughts talk back.'],
  ['It Takes Two', 13, 'Adventure', 2021, ['PS5', 'Xbox', 'PC', 'Switch'], 'A co op adventure for two players, and only two.'],
  ['Tetris Effect', 14, 'Puzzle', 2018, ['PS5', 'Xbox', 'PC', 'Switch'], 'Classic Tetris wrapped in music, light and sound.'],
  ['Outer Wilds', 15, 'Adventure', 2019, ['PS5', 'Xbox', 'PC', 'Switch'], 'Explore a tiny solar system caught in a 22 minute time loop.'],
  ['Dead Cells', 16, 'Roguelike', 2018, ['Switch', 'PS5', 'Xbox', 'PC', 'Mobile'], 'Fast action runs through an ever changing castle.'],
  ['Terraria', 17, 'Sandbox', 2011, ['Switch', 'PS5', 'Xbox', 'PC', 'Mobile'], 'Dig, fight and build in a 2D world packed with bosses.'],
  ['The Witcher 3: Wild Hunt', 18, 'RPG', 2015, ['PS5', 'Xbox', 'PC', 'Switch'], 'Geralt searches for his adopted daughter across a war torn land.'],
  ['God of War Ragnarök', 19, 'Action', 2022, ['PS5', 'PC'], 'Kratos and Atreus journey through the Nine Realms.'],
  ['Super Mario Odyssey', 0, 'Platformer', 2017, ['Switch'], 'Mario and his living hat travel kingdom to kingdom.'],
  ['Animal Crossing: New Horizons', 0, 'Simulation', 2020, ['Switch'], 'Build a life on a quiet island, one day at a time.'],
  ['Sekiro: Shadows Die Twice', 2, 'Action', 2019, ['PS5', 'Xbox', 'PC'], 'A shinobi fights with sword, prosthetic arm and perfect timing.'],
];

export const AUTHORS: [name: string, handle: string, verified: boolean, joined: string][] = [
  ['Bob Alvarez', 'bob', true, '2023-02-11'],
  ['Jack Morgan', 'jackm', false, '2023-06-02'],
  ['Mario Rossi', 'mario', true, '2022-11-20'],
  ['Priya Nair', 'priya', true, '2024-01-15'],
  ['Lena Fischer', 'lena', false, '2024-04-08'],
  ['Kenji Sato', 'kenji', true, '2022-08-30'],
  ['Amara Okafor', 'amara', false, '2024-09-19'],
  ['Sam Carter', 'samc', false, '2025-01-05'],
  ['Elif Demir', 'elif', true, '2023-10-27'],
  ['Diego Ramos', 'diego', false, '2024-12-01'],
];

// [game index, author index, rating, text]
export const REVIEWS: [number, number, number, string][] = [
  [0, 0, 10, 'Every hill hides something. I stopped following the main quest for a week and did not regret it.'],
  [0, 2, 10, 'Building weird vehicles out of logs and fans never gets old.'],
  [0, 3, 9, 'Huge and generous. The sky islands are the best part.'],
  [1, 0, 9, 'Midgar finally feels like a real city. Combat mixes action and menus really well.'],
  [1, 1, 7, 'Looks great, but the padding in the middle chapters drags.'],
  [1, 5, 8, 'The soundtrack alone is worth it.'],
  [2, 2, 7, 'Brutal at first. Then it clicks and you cannot put it down.'],
  [2, 5, 10, 'The open world makes the hard parts optional, which makes them fun.'],
  [2, 6, 9, 'I died about four hundred times. I would do it again.'],
  [2, 4, 6, 'Beautiful, but the difficulty is not for me.'],
  [3, 1, 5, 'Fun with friends, but blue shells still ruin my day.'],
  [3, 7, 8, 'The best party game in the house. Easy to pick up for anyone.'],
  [3, 3, 8, 'So many tracks. Rainbow Road is still a nightmare.'],
  [4, 1, 8, 'Open world Pokémon is a great idea, even if it runs rough.'],
  [4, 6, 6, 'Charming creatures, shaky frame rate.'],
  [5, 3, 10, 'Every run tells a bit more of the story. Clever and stylish.'],
  [5, 5, 9, 'Tight combat and the best voice acting in any indie game.'],
  [5, 7, 9, 'I keep saying one more run. It is never one more run.'],
  [6, 4, 10, 'My comfort game. Farming, fishing and the town festivals.'],
  [6, 6, 9, 'Made by one person, which is still hard to believe.'],
  [6, 1, 8, 'Slow at first, then you lose whole weekends.'],
  [7, 2, 10, 'Tough platforming with a kind heart. The assist mode is a great idea.'],
  [7, 4, 9, 'The music pushes you through every hard screen.'],
  [8, 5, 9, 'A huge, moody world with great bosses. Worth every death.'],
  [8, 0, 8, 'Getting lost is half the fun. Buy the map early.'],
  [8, 7, 7, 'Gorgeous art, but backtracking wore me down.'],
  [9, 3, 10, 'Every choice matters, and the characters feel alive.'],
  [9, 0, 9, 'A tabletop campaign that never ends. In a good way.'],
  [9, 6, 10, 'I made one choice early and it paid off forty hours later.'],
  [10, 1, 8, 'Driving across Mexico in the rain at sunset. Lovely.'],
  [10, 7, 9, 'The best looking racing game I have played.'],
  [11, 4, 9, 'Still the game I come back to with my kids.'],
  [11, 2, 8, 'Endless and calm, until a creeper shows up.'],
  [12, 0, 10, 'Smart puzzles and the funniest writing in games.'],
  [12, 5, 10, 'The co op mode is a perfect weekend with a friend.'],
  [13, 3, 9, 'A detective game where your own thoughts argue with you.'],
  [13, 1, 6, 'Brilliant writing, but there is a lot of reading.'],
  [14, 6, 9, 'You need a partner, and you will both laugh a lot.'],
  [14, 7, 8, 'Every level plays like a new game.'],
  [15, 2, 9, 'Tetris with music and lights that somehow make you emotional.'],
  [15, 4, 8, 'Relaxing and intense at the same time.'],
  [16, 8, 10, 'The less you know going in, the better. A true mystery.'],
  [16, 3, 10, 'I took notes on paper like a real explorer.'],
  [16, 9, 7, 'Amazing ideas, but the time loop stressed me out.'],
  [17, 9, 9, 'Fast, fluid and endlessly replayable.'],
  [17, 7, 8, 'Great on a phone for short runs.'],
  [18, 8, 9, 'Way deeper than it looks. Hundreds of hours in.'],
  [18, 2, 8, 'The boss rush at the end is pure chaos.'],
  [19, 0, 10, 'Side quests better than most main stories.'],
  [19, 8, 9, 'Gwent alone took twenty hours of my life.'],
  [19, 5, 9, 'A world that feels lived in.'],
  [20, 9, 9, 'A big, emotional story with great combat.'],
  [20, 1, 8, 'Spectacular, though it holds your hand a bit much.'],
  [21, 2, 10, 'Pure joy. Every kingdom is a toy box.'],
  [21, 6, 9, 'The hat mechanic is so clever.'],
  [22, 4, 9, 'Got me through a long winter.'],
  [22, 9, 6, 'Relaxing, but it runs out of things to do.'],
  [23, 5, 10, 'The hardest game I have loved. Parry or perish.'],
  [23, 8, 8, 'Demanding but fair once you learn the rhythm.'],
  [4, 0, 7, 'Fun to explore with friends online.'],
  [10, 3, 7, 'Lots to do, though the map gets crowded.'],
  [13, 5, 10, 'Nothing else plays like it.'],
  [7, 1, 8, 'Hard but fair. The strawberries are optional, I promise.'],
  [9, 8, 10, 'The best role playing game in years.'],
];

const day = 86_400_000;
const base = Date.UTC(2025, 0, 10);

/** Rows ready to insert, with stable ids and dates. */
export function seedRows() {
  return {
    studios: STUDIOS.map(([name, country, founded], i) => ({ id: i + 1, name, country, founded })),
    games: GAMES.map(([title, s, genre, year, platforms, summary], i) => ({ id: i + 1, title, studio_id: s + 1, genre, release_year: year, platforms: JSON.stringify(platforms), summary })),
    authors: AUTHORS.map(([name, handle, verified, joined], i) => ({ id: i + 1, name, handle, verified: verified ? 1 : 0, joined_at: joined })),
    reviews: REVIEWS.map(([g, a, rating, content], i) => ({ id: i + 1, game_id: g + 1, author_id: a + 1, rating, content, created_at: new Date(base + i * 5 * day + (i % 7) * 3_600_000).toISOString() })),
  };
}

const lit = (v: string | number) => (typeof v === 'number' ? String(v) : `'${v.replace(/'/g, "''")}'`);
const insert = (table: string, rows: Record<string, string | number>[]) =>
  rows.map((r) => `INSERT INTO ${table} (${Object.keys(r).join(', ')}) VALUES (${Object.values(r).map(lit).join(', ')});`);

/** Statements that wipe the sample tables and restore the seed. */
export function seedSql(): string[] {
  const { studios, games, authors, reviews } = seedRows();
  return [
    'DELETE FROM reviews;', 'DELETE FROM games;', 'DELETE FROM authors;', 'DELETE FROM studios;',
    "DELETE FROM sqlite_sequence WHERE name IN ('reviews', 'games', 'authors', 'studios');",
    ...insert('studios', studios), ...insert('games', games), ...insert('authors', authors), ...insert('reviews', reviews),
  ];
}
