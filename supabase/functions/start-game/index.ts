// Supabase Edge Function: start-game
// Generates unique bingo cards for all players, fills with bots if needed,
// and transitions room to 'active'

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const MIN_PLAYERS = 5;

const BOT_NAMES = [
  'BingoBot', 'SportsFan99', 'CardShark', 'LuckyDaub', 'GoalieGuru',
  'Slam_Dunk_Dave', 'TouchdownTerry', 'AceServer', 'HatTrickHank', 'HomeRunHero',
  'WicketWizard', 'TryScorer', 'BirdieBlaster', 'KnockoutKing', 'PuckDropper',
];

interface StartGameRequest {
  roomId: string;
}

interface GamePlayer {
  id: string;
  room_id: string;
  user_id: string | null;
  is_bot: boolean;
  bot_name: string | null;
}

interface GameRoom {
  id: string;
  sport_id: string;
  status: string;
  min_players: number;
  max_players: number;
}

interface Sport {
  id: string;
  call_items: string[];
}

/**
 * Fisher-Yates shuffle — returns a new shuffled array
 */
function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generate a 5x5 bingo card from the sport's call_items.
 * Center cell [2][2] is always 'FREE'.
 * Each card is unique (shuffled independently).
 */
function generateBingoCard(callItems: string[]): string[][] {
  if (callItems.length < 24) {
    throw new Error(`Not enough call items: need at least 24, got ${callItems.length}`);
  }

  const shuffled = shuffle(callItems);
  // Take 24 unique items (excluding FREE)
  const selected = shuffled.slice(0, 24);

  const card: string[][] = [];
  let idx = 0;

  for (let r = 0; r < 5; r++) {
    const row: string[] = [];
    for (let c = 0; c < 5; c++) {
      if (r === 2 && c === 2) {
        row.push('FREE');
      } else {
        row.push(selected[idx++]);
      }
    }
    card.push(row);
  }

  return card;
}

/**
 * Initial marked positions — all false except FREE center
 */
function initialMarkedPositions(): boolean[][] {
  return Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 5 }, (_, c) => r === 2 && c === 2)
  );
}

/**
 * Pick a random unused bot name
 */
function pickBotName(usedNames: Set<string>): string {
  const available = BOT_NAMES.filter((n) => !usedNames.has(n));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }
  return `Bot_${Math.floor(Math.random() * 9999)}`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: StartGameRequest;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { roomId } = body;
  if (!roomId) {
    return new Response(JSON.stringify({ error: 'roomId is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    // 1. Fetch the game room
    const { data: roomData, error: roomError } = await supabase
      .from('game_rooms')
      .select('id, sport_id, status, min_players, max_players')
      .eq('id', roomId)
      .single();

    if (roomError || !roomData) {
      return new Response(JSON.stringify({ error: 'Game room not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const room = roomData as GameRoom;

    if (room.status !== 'waiting') {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Room is already ${room.status}`,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Fetch sport call items
    const { data: sportData, error: sportError } = await supabase
      .from('sports')
      .select('id, call_items')
      .eq('id', room.sport_id)
      .single();

    if (sportError || !sportData) {
      return new Response(JSON.stringify({ error: 'Sport not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const sport = sportData as Sport;
    const callItems: string[] = Array.isArray(sport.call_items)
      ? sport.call_items
      : (sport.call_items as unknown as string[]);

    if (callItems.length < 24) {
      return new Response(
        JSON.stringify({ error: `Sport ${room.sport_id} has too few call items (${callItems.length})` }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 3. Fetch existing real players in the room
    const { data: existingPlayers, error: playersError } = await supabase
      .from('game_players')
      .select('id, room_id, user_id, is_bot, bot_name')
      .eq('room_id', roomId);

    if (playersError) {
      return new Response(JSON.stringify({ error: playersError.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const players = (existingPlayers ?? []) as GamePlayer[];
    const realPlayers = players.filter((p) => !p.is_bot);
    const minRequired = Math.max(room.min_players ?? MIN_PLAYERS, MIN_PLAYERS);

    // 4. Generate cards for all existing players (real + existing bots)
    const cardUpdates: Array<Promise<void>> = [];
    const initialMarked = initialMarkedPositions();

    for (const player of players) {
      const card = generateBingoCard(callItems);
      cardUpdates.push(
        supabase
          .from('game_players')
          .update({
            card,
            marked_positions: initialMarked,
            has_bingo: false,
          })
          .eq('id', player.id)
          .then(({ error }) => {
            if (error) throw new Error(`Card update failed for player ${player.id}: ${error.message}`);
          })
      );
    }

    // 5. Create bot players if not enough real players
    const totalAfterExisting = players.length;
    const botsNeeded = Math.max(0, minRequired - totalAfterExisting);
    const usedBotNames = new Set(players.map((p) => p.bot_name).filter(Boolean) as string[]);

    const botInserts: Array<{
      room_id: string;
      user_id: null;
      is_bot: boolean;
      bot_name: string;
      card: string[][];
      marked_positions: boolean[][];
      has_bingo: boolean;
    }> = [];

    for (let i = 0; i < botsNeeded; i++) {
      const botName = pickBotName(usedBotNames);
      usedBotNames.add(botName);
      const card = generateBingoCard(callItems);
      botInserts.push({
        room_id: roomId,
        user_id: null,
        is_bot: true,
        bot_name: botName,
        card,
        marked_positions: initialMarked,
        has_bingo: false,
      });
    }

    // Execute all card updates
    await Promise.all(cardUpdates);

    // Insert bot players
    if (botInserts.length > 0) {
      const { error: botError } = await supabase
        .from('game_players')
        .insert(botInserts);

      if (botError) {
        return new Response(
          JSON.stringify({ error: `Failed to create bot players: ${botError.message}` }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 6. Mark room as active
    const { error: activateError } = await supabase
      .from('game_rooms')
      .update({
        status: 'active',
        started_at: new Date().toISOString(),
      })
      .eq('id', roomId);

    if (activateError) {
      return new Response(
        JSON.stringify({ error: `Failed to activate room: ${activateError.message}` }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const totalPlayers = totalAfterExisting + botsNeeded;

    return new Response(
      JSON.stringify({
        success: true,
        roomId,
        totalPlayers,
        realPlayers: realPlayers.length,
        botsAdded: botsNeeded,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('start-game error:', message);
    return new Response(JSON.stringify({ error: message, success: false }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
