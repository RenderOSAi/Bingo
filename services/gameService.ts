import { supabase } from './supabase';

// ---------------------------------------------------------------------------
// Bingo card generation
// ---------------------------------------------------------------------------

/**
 * Randomly shuffles an array in-place using Fisher-Yates and returns it.
 */
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a 5x5 bingo card from the provided call items.
 * Position [2][2] is always 'FREE SPACE'.
 * Requires at least 24 unique items (the FREE SPACE fills the 25th slot).
 */
export function generateBingoCard(callItems: string[]): string[][] {
  if (callItems.length < 24) {
    throw new Error(
      `generateBingoCard requires at least 24 call items, received ${callItems.length}`
    );
  }

  // Pick 24 random unique items
  const pool = shuffle([...callItems]).slice(0, 24);

  const grid: string[][] = [];
  let idx = 0;

  for (let row = 0; row < 5; row++) {
    const rowArr: string[] = [];
    for (let col = 0; col < 5; col++) {
      if (row === 2 && col === 2) {
        rowArr.push('FREE SPACE');
      } else {
        rowArr.push(pool[idx++]);
      }
    }
    grid.push(rowArr);
  }

  return grid;
}

// ---------------------------------------------------------------------------
// Bingo win detection
// ---------------------------------------------------------------------------

type BingoResult = false | 'line' | 'full_house';

/**
 * Checks if the given marked grid constitutes a bingo win.
 * Checks all 5 rows, all 5 columns, and both diagonals for a line.
 * Checks all 25 cells for full_house.
 * A cell is considered marked if it appears in calledItems OR is the FREE SPACE.
 *
 * The `marked` parameter is the source of truth for what has been marked
 * (the caller is responsible for keeping it in sync with calledItems and the
 * FREE SPACE pre-mark).
 */
export function checkBingo(
  card: string[][],
  marked: boolean[][],
  _calledItems: string[]
): BingoResult {
  // Build an effective marked grid that always treats FREE SPACE as marked
  const effective: boolean[][] = marked.map((row, ri) =>
    row.map((cell, ci) => (ri === 2 && ci === 2 ? true : cell))
  );

  // Check rows
  for (let row = 0; row < 5; row++) {
    if (effective[row].every((cell) => cell)) {
      // Might still be full house — fall through to full house check
      if (effective.flat().every((c) => c)) return 'full_house';
      return 'line';
    }
  }

  // Check columns
  for (let col = 0; col < 5; col++) {
    if (effective.every((row) => row[col])) {
      if (effective.flat().every((c) => c)) return 'full_house';
      return 'line';
    }
  }

  // Check main diagonal (top-left → bottom-right)
  if ([0, 1, 2, 3, 4].every((i) => effective[i][i])) {
    if (effective.flat().every((c) => c)) return 'full_house';
    return 'line';
  }

  // Check anti-diagonal (top-right → bottom-left)
  if ([0, 1, 2, 3, 4].every((i) => effective[i][4 - i])) {
    if (effective.flat().every((c) => c)) return 'full_house';
    return 'line';
  }

  // Check full house even when no line was found (edge case: all cells marked
  // but counted individually rather than via a pattern — shouldn't normally
  // happen, but guard anyway)
  if (effective.flat().every((c) => c)) return 'full_house';

  return false;
}

// ---------------------------------------------------------------------------
// Room operations
// ---------------------------------------------------------------------------

/**
 * Deducts chipCost from the user's profile and inserts a game_players record,
 * placing the user into the specified room.
 */
export async function joinGameRoom(
  userId: string,
  roomId: string,
  chipCost: number
): Promise<void> {
  // Deduct chips in a single RPC call to avoid race conditions
  const { error: rpcError } = await supabase.rpc('spend_chips', {
    p_user_id: userId,
    p_amount: chipCost,
  });

  if (rpcError) throw rpcError;

  const { error: joinError } = await supabase.from('game_players').insert({
    user_id: userId,
    room_id: roomId,
  });

  if (joinError) throw joinError;
}

/**
 * Finds an open lobby for the given sport or creates one if none exists.
 * Returns the room ID and seconds until the game starts.
 */
export async function getOrCreateLobby(
  sportId: string
): Promise<{ roomId: string; secondsToStart: number }> {
  // Try to find an existing waiting room for this sport
  const { data: existing, error: fetchError } = await supabase
    .from('game_rooms')
    .select('id, starts_at')
    .eq('sport_id', sportId)
    .eq('status', 'waiting')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (fetchError) throw fetchError;

  if (existing) {
    const startsAt = existing.starts_at ? new Date(existing.starts_at) : null;
    const secondsToStart = startsAt
      ? Math.max(0, Math.round((startsAt.getTime() - Date.now()) / 1000))
      : 60;
    return { roomId: existing.id, secondsToStart };
  }

  // No open lobby — create one that starts in 60 seconds
  const startsAt = new Date(Date.now() + 60_000).toISOString();

  const { data: created, error: createError } = await supabase
    .from('game_rooms')
    .insert({
      sport_id: sportId,
      status: 'waiting',
      starts_at: startsAt,
    })
    .select('id')
    .single();

  if (createError) throw createError;

  return { roomId: created.id, secondsToStart: 60 };
}
