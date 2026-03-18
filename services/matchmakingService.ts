import { supabase } from './supabase';
import { GamePlayer } from '../stores/gameStore';

// ---------------------------------------------------------------------------
// Types for realtime payloads
// ---------------------------------------------------------------------------

interface LobbyUpdate {
  players: GamePlayer[];
  status: 'waiting' | 'active' | 'finished';
  secondsToStart: number;
}

// ---------------------------------------------------------------------------
// subscribeToLobby
// ---------------------------------------------------------------------------

/**
 * Subscribes to lobby updates for a given room via Supabase Realtime.
 * Calls `onUpdate` whenever the player list or room status changes.
 * Returns an unsubscribe function that tears down the channel.
 */
export function subscribeToLobby(
  roomId: string,
  onUpdate: (update: LobbyUpdate) => void
): () => void {
  const channel = supabase
    .channel(`lobby:${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'game_players',
        filter: `room_id=eq.${roomId}`,
      },
      async () => {
        // Re-fetch the full player list and current room status on any change
        try {
          const [playersResult, roomResult] = await Promise.all([
            supabase
              .from('game_players')
              .select('id, user_id, room_id, username, has_bingo, joined_at')
              .eq('room_id', roomId),
            supabase
              .from('game_rooms')
              .select('status, starts_at')
              .eq('id', roomId)
              .single(),
          ]);

          if (playersResult.error) throw playersResult.error;
          if (roomResult.error) throw roomResult.error;

          const startsAt = roomResult.data.starts_at
            ? new Date(roomResult.data.starts_at)
            : null;
          const secondsToStart = startsAt
            ? Math.max(0, Math.round((startsAt.getTime() - Date.now()) / 1000))
            : 0;

          onUpdate({
            players: (playersResult.data ?? []) as GamePlayer[],
            status: roomResult.data.status as LobbyUpdate['status'],
            secondsToStart,
          });
        } catch (err) {
          console.warn('subscribeToLobby: error fetching lobby update', err);
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'game_rooms',
        filter: `id=eq.${roomId}`,
      },
      async () => {
        // Room row itself changed (e.g. status → active); re-fetch everything
        try {
          const [playersResult, roomResult] = await Promise.all([
            supabase
              .from('game_players')
              .select('id, user_id, room_id, username, has_bingo, joined_at')
              .eq('room_id', roomId),
            supabase
              .from('game_rooms')
              .select('status, starts_at')
              .eq('id', roomId)
              .single(),
          ]);

          if (playersResult.error) throw playersResult.error;
          if (roomResult.error) throw roomResult.error;

          const startsAt = roomResult.data.starts_at
            ? new Date(roomResult.data.starts_at)
            : null;
          const secondsToStart = startsAt
            ? Math.max(0, Math.round((startsAt.getTime() - Date.now()) / 1000))
            : 0;

          onUpdate({
            players: (playersResult.data ?? []) as GamePlayer[],
            status: roomResult.data.status as LobbyUpdate['status'],
            secondsToStart,
          });
        } catch (err) {
          console.warn('subscribeToLobby: error handling room update', err);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ---------------------------------------------------------------------------
// subscribeToGame
// ---------------------------------------------------------------------------

/**
 * Subscribes to live game events for an active room.
 *
 * - `onCallItem`      — called whenever a new bingo item is announced
 * - `onWinner`        — called with the winning GamePlayer once a winner is recorded
 * - `onPlayersUpdate` — called whenever the player list changes (e.g. someone gets bingo)
 *
 * Returns an unsubscribe function.
 */
export function subscribeToGame(
  roomId: string,
  onCallItem: (item: string) => void,
  onWinner: (winner: GamePlayer) => void,
  onPlayersUpdate: (players: GamePlayer[]) => void
): () => void {
  const channel = supabase
    .channel(`game:${roomId}`)
    // New call items
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'game_calls',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        const item = (payload.new as { call_item?: string })?.call_item;
        if (item) onCallItem(item);
      }
    )
    // Player updates (bingo claims, etc.)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'game_players',
        filter: `room_id=eq.${roomId}`,
      },
      async (payload) => {
        const updated = payload.new as Partial<GamePlayer> & { has_bingo?: boolean };

        // If a player has set has_bingo = true, treat them as the winner
        if (updated.has_bingo) {
          try {
            const { data, error } = await supabase
              .from('game_players')
              .select('id, user_id, room_id, username, has_bingo, joined_at')
              .eq('room_id', roomId)
              .eq('has_bingo', true)
              .limit(1)
              .single();

            if (!error && data) {
              onWinner(data as GamePlayer);
            }
          } catch (err) {
            console.warn('subscribeToGame: error fetching winner', err);
          }
        }

        // Always refresh the full player list
        try {
          const { data, error } = await supabase
            .from('game_players')
            .select('id, user_id, room_id, username, has_bingo, joined_at')
            .eq('room_id', roomId);

          if (!error && data) {
            onPlayersUpdate(data as GamePlayer[]);
          }
        } catch (err) {
          console.warn('subscribeToGame: error refreshing players', err);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ---------------------------------------------------------------------------
// leaveGame
// ---------------------------------------------------------------------------

/**
 * Removes a player from a game room.
 * Deletes the game_players row; the server-side logic handles chip refunds
 * (if applicable) via database triggers or RPC.
 */
export async function leaveGame(roomId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('game_players')
    .delete()
    .eq('room_id', roomId)
    .eq('user_id', userId);

  if (error) throw error;
}
