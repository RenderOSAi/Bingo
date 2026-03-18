// Supabase Edge Function: call-number
// Called every 3-5 seconds during an active game to draw the next item.
// Can be invoked by the client (host) or scheduled via pg_cron for server-authoritative calling.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// Bot win probability cap — bots win no more than ~20% of the time
const BOT_WIN_CAP = 0.2;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function checkBingo(marked: boolean[][]): boolean {
  // Rows
  for (let r = 0; r < 5; r++) {
    if (marked[r]?.every(Boolean)) return true;
  }
  // Columns
  for (let c = 0; c < 5; c++) {
    if (marked.every((row) => row[c])) return true;
  }
  // Main diagonal
  if ([0, 1, 2, 3, 4].every((i) => marked[i]?.[i])) return true;
  // Anti-diagonal
  if ([0, 1, 2, 3, 4].every((i) => marked[i]?.[4 - i])) return true;
  return false;
}

function markBotCard(
  card: string[][],
  marked: boolean[][],
  calledItems: Set<string>
): boolean[][] {
  return marked.map((row, r) =>
    row.map((cell, c) => {
      if (cell) return true;
      if (r === 2 && c === 2) return true; // FREE
      return calledItems.has(card[r]?.[c] ?? '');
    })
  );
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: { roomId: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { roomId } = body;
  if (!roomId) {
    return new Response(JSON.stringify({ error: 'roomId required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    // 1. Fetch room state
    const { data: room, error: roomErr } = await supabase
      .from('game_rooms')
      .select('id, sport_id, status, called_items, winner_id')
      .eq('id', roomId)
      .single();

    if (roomErr || !room) {
      return new Response(JSON.stringify({ error: 'Room not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (room.status !== 'active') {
      return new Response(
        JSON.stringify({ done: true, reason: `Room status is ${room.status}` }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (room.winner_id) {
      return new Response(
        JSON.stringify({ done: true, reason: 'Game already has a winner' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Fetch sport call items
    const { data: sport, error: sportErr } = await supabase
      .from('sports')
      .select('call_items')
      .eq('id', room.sport_id)
      .single();

    if (sportErr || !sport) {
      return new Response(JSON.stringify({ error: 'Sport not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const allItems: string[] = Array.isArray(sport.call_items) ? sport.call_items : [];
    const calledItems: string[] = Array.isArray(room.called_items) ? room.called_items : [];
    const calledSet = new Set(calledItems);

    // 3. Pick next uncalled item randomly
    const remaining = allItems.filter((item) => !calledSet.has(item));

    if (remaining.length === 0) {
      // All items called — game over with no winner (rare edge case)
      await supabase
        .from('game_rooms')
        .update({ status: 'finished', finished_at: new Date().toISOString() })
        .eq('id', roomId);

      return new Response(
        JSON.stringify({ done: true, reason: 'All items called' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const shuffledRemaining = shuffle(remaining);
    const nextItem = shuffledRemaining[0];
    const newCalledItems = [...calledItems, nextItem];
    const newCalledSet = new Set(newCalledItems);

    // 4. Update room with new called item
    const { error: updateRoomErr } = await supabase
      .from('game_rooms')
      .update({
        called_items: newCalledItems,
        current_item: nextItem,
      })
      .eq('id', roomId);

    if (updateRoomErr) {
      return new Response(JSON.stringify({ error: updateRoomErr.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 5. Update bot players — auto-mark their cards
    const { data: botPlayers } = await supabase
      .from('game_players')
      .select('id, card, marked_positions, has_bingo')
      .eq('room_id', roomId)
      .eq('is_bot', true)
      .eq('has_bingo', false);

    if (botPlayers && botPlayers.length > 0) {
      const botBingos: string[] = [];

      for (const bot of botPlayers) {
        const card: string[][] = Array.isArray(bot.card) ? bot.card : [];
        const marked: boolean[][] = Array.isArray(bot.marked_positions)
          ? bot.marked_positions
          : Array.from({ length: 5 }, () => Array(5).fill(false));

        const newMarked = markBotCard(card, marked, newCalledSet);
        const hasBingo = checkBingo(newMarked);

        await supabase
          .from('game_players')
          .update({
            marked_positions: newMarked,
            has_bingo: hasBingo,
            ...(hasBingo && { bingo_pattern: 'line' }),
          })
          .eq('id', bot.id);

        if (hasBingo) {
          botBingos.push(bot.id);
        }
      }

      // Handle bot win (capped at BOT_WIN_CAP probability when real players exist)
      if (botBingos.length > 0) {
        const { count: realPlayerCount } = await supabase
          .from('game_players')
          .select('*', { count: 'exact', head: true })
          .eq('room_id', roomId)
          .eq('is_bot', false);

        const allowBotWin = !realPlayerCount || realPlayerCount === 0
          || Math.random() < BOT_WIN_CAP;

        if (allowBotWin) {
          const winnerBotId = botBingos[0];
          await supabase
            .from('game_rooms')
            .update({
              status: 'finished',
              finished_at: new Date().toISOString(),
              // winner_id stays null for bots (they don't have a user_id)
            })
            .eq('id', roomId);
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        calledItem: nextItem,
        totalCalled: newCalledItems.length,
        remaining: remaining.length - 1,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('call-number error:', message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
