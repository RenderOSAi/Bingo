// Supabase Edge Function: verify-bingo
// Receives a bingo claim, verifies it server-side, awards chips if valid

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// Chips awarded per finish position
const CHIPS_BY_POSITION: Record<number, number> = {
  1: 20,
  2: 10,
  3: 5,
};
const DEFAULT_PARTICIPATION_CHIPS = 2;

interface VerifyRequest {
  roomId: string;
  userId: string;
  markedPositions: boolean[][];
}

interface GamePlayer {
  id: string;
  room_id: string;
  user_id: string;
  card: string[][];
  marked_positions: boolean[][];
  has_bingo: boolean;
  finish_position: number | null;
  chips_earned: number | null;
}

interface GameRoom {
  id: string;
  sport_id: string;
  status: string;
  called_items: string[];
  winner_id: string | null;
}

type BingoPattern =
  | 'row_0' | 'row_1' | 'row_2' | 'row_3' | 'row_4'
  | 'col_0' | 'col_1' | 'col_2' | 'col_3' | 'col_4'
  | 'diag_main' | 'diag_anti';

function checkBingoPattern(marked: boolean[][]): BingoPattern | null {
  // Check rows
  for (let r = 0; r < 5; r++) {
    if (marked[r]?.every((v) => v)) {
      return `row_${r}` as BingoPattern;
    }
  }

  // Check columns
  for (let c = 0; c < 5; c++) {
    if (marked.every((row) => row[c])) {
      return `col_${c}` as BingoPattern;
    }
  }

  // Check main diagonal (top-left to bottom-right)
  if ([0, 1, 2, 3, 4].every((i) => marked[i]?.[i])) {
    return 'diag_main';
  }

  // Check anti-diagonal (top-right to bottom-left)
  if ([0, 1, 2, 3, 4].every((i) => marked[i]?.[4 - i])) {
    return 'diag_anti';
  }

  return null;
}

function validateMarkedPositions(
  card: string[][],
  markedPositions: boolean[][],
  calledSet: Set<string>
): { valid: boolean; reason?: string } {
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (!markedPositions[r]?.[c]) continue;

      // Free space is always valid
      if (r === 2 && c === 2) continue;

      const cellText = card[r]?.[c];
      if (!cellText) {
        return { valid: false, reason: `Missing cell at [${r}][${c}]` };
      }

      if (!calledSet.has(cellText)) {
        return {
          valid: false,
          reason: `Cell "${cellText}" at [${r}][${c}] was not called`,
        };
      }
    }
  }
  return { valid: true };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: VerifyRequest;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { roomId, userId, markedPositions } = body;

  if (!roomId || !userId || !markedPositions) {
    return new Response(
      JSON.stringify({ error: 'Missing required fields: roomId, userId, markedPositions' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Validate markedPositions structure
  if (
    !Array.isArray(markedPositions) ||
    markedPositions.length !== 5 ||
    markedPositions.some((row) => !Array.isArray(row) || row.length !== 5)
  ) {
    return new Response(
      JSON.stringify({ error: 'markedPositions must be a 5x5 boolean array' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    // 1. Fetch the game room
    const { data: roomData, error: roomError } = await supabase
      .from('game_rooms')
      .select('id, sport_id, status, called_items, winner_id')
      .eq('id', roomId)
      .single();

    if (roomError || !roomData) {
      return new Response(
        JSON.stringify({ error: 'Game room not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const room = roomData as GameRoom;

    if (room.status !== 'active') {
      return new Response(
        JSON.stringify({ error: 'Game is not active', valid: false, pattern: null, chipsEarned: 0 }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Fetch the player record
    const { data: playerData, error: playerError } = await supabase
      .from('game_players')
      .select('id, room_id, user_id, card, marked_positions, has_bingo, finish_position, chips_earned')
      .eq('room_id', roomId)
      .eq('user_id', userId)
      .single();

    if (playerError || !playerData) {
      return new Response(
        JSON.stringify({ error: 'Player not found in this game' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const player = playerData as GamePlayer;

    // Already claimed bingo
    if (player.has_bingo) {
      return new Response(
        JSON.stringify({
          valid: false,
          pattern: player.bingo_pattern ?? null,
          chipsEarned: player.chips_earned ?? 0,
          message: 'Bingo already claimed',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const calledItems: string[] = Array.isArray(room.called_items) ? room.called_items : [];
    const calledSet = new Set(calledItems);

    // 3. Validate each marked cell is in called_items (or free space)
    const cardData: string[][] = player.card as string[][];
    const validation = validateMarkedPositions(cardData, markedPositions, calledSet);

    if (!validation.valid) {
      return new Response(
        JSON.stringify({
          valid: false,
          pattern: null,
          chipsEarned: 0,
          reason: validation.reason,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 4. Check for bingo pattern
    const pattern = checkBingoPattern(markedPositions);

    if (!pattern) {
      return new Response(
        JSON.stringify({
          valid: false,
          pattern: null,
          chipsEarned: 0,
          reason: 'No valid bingo pattern found',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 5. Determine finish position (count existing bingos in this room)
    const { count: existingBingos } = await supabase
      .from('game_players')
      .select('id', { count: 'exact', head: true })
      .eq('room_id', roomId)
      .eq('has_bingo', true);

    const finishPosition = (existingBingos ?? 0) + 1;
    const chipsEarned = CHIPS_BY_POSITION[finishPosition] ?? DEFAULT_PARTICIPATION_CHIPS;

    // 6. Update game_players: set has_bingo, pattern, position, chips_earned, marked_positions
    const { error: updatePlayerError } = await supabase
      .from('game_players')
      .update({
        has_bingo: true,
        bingo_pattern: pattern,
        finish_position: finishPosition,
        chips_earned: chipsEarned,
        marked_positions: markedPositions,
      })
      .eq('id', player.id);

    if (updatePlayerError) {
      console.error('Failed to update game player:', updatePlayerError);
      return new Response(
        JSON.stringify({ error: 'Failed to record bingo' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 7. Award chips + update profile stats
    const { error: profileError } = await supabase.rpc('increment_chips_and_wins', {
      p_user_id: userId,
      p_chips: chipsEarned,
      p_is_win: finishPosition === 1,
    });

    if (profileError) {
      // Try manual update as fallback
      console.warn('RPC not available, falling back to manual update');
      const { data: currentProfile } = await supabase
        .from('profiles')
        .select('chips, total_wins, total_games')
        .eq('id', userId)
        .single();

      if (currentProfile) {
        await supabase
          .from('profiles')
          .update({
            chips: (currentProfile.chips ?? 0) + chipsEarned,
            total_wins: finishPosition === 1
              ? (currentProfile.total_wins ?? 0) + 1
              : currentProfile.total_wins ?? 0,
            total_games: (currentProfile.total_games ?? 0) + 1,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId);
      }
    }

    // 8. Log chip transaction
    await supabase.from('chip_transactions').insert({
      user_id: userId,
      amount: chipsEarned,
      reason: `Bingo! ${pattern} — position #${finishPosition}`,
      room_id: roomId,
    });

    // 9. If first bingo, mark room winner
    if (finishPosition === 1 && !room.winner_id) {
      await supabase
        .from('game_rooms')
        .update({ winner_id: userId })
        .eq('id', roomId);
    }

    return new Response(
      JSON.stringify({
        valid: true,
        pattern,
        chipsEarned,
        finishPosition,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('verify-bingo error:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
