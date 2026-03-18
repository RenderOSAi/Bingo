import { create } from 'zustand';

export interface GameRoom {
  id: string;
  sport_id: string;
  status: 'waiting' | 'active' | 'finished';
  max_players: number;
  chip_cost: number;
  starts_at: string | null;
  created_at: string;
}

export interface GamePlayer {
  id: string;
  user_id: string;
  room_id: string;
  username: string;
  has_bingo: boolean;
  joined_at: string;
}

export interface BingoCard {
  grid: string[][];
  marked: boolean[][];
}

type GameStatus = 'idle' | 'waiting' | 'active' | 'finished';

interface GameState {
  currentRoom: GameRoom | null;
  myCard: BingoCard | null;
  calledItems: string[];
  currentCall: string | null;
  players: GamePlayer[];
  gameStatus: GameStatus;
  winner: GamePlayer | null;
  timeToStart: number;

  setRoom: (room: GameRoom | null) => void;
  setCard: (card: string[][], marked: boolean[][]) => void;
  markCell: (row: number, col: number) => void;
  addCalledItem: (item: string) => void;
  setPlayers: (players: GamePlayer[]) => void;
  setWinner: (player: GamePlayer) => void;
  setGameStatus: (status: GameStatus) => void;
  setTimeToStart: (seconds: number) => void;
  reset: () => void;
}

const initialState: Omit<
  GameState,
  | 'setRoom'
  | 'setCard'
  | 'markCell'
  | 'addCalledItem'
  | 'setPlayers'
  | 'setWinner'
  | 'setGameStatus'
  | 'setTimeToStart'
  | 'reset'
> = {
  currentRoom: null,
  myCard: null,
  calledItems: [],
  currentCall: null,
  players: [],
  gameStatus: 'idle',
  winner: null,
  timeToStart: 0,
};

export const useGameStore = create<GameState>()((set, get) => ({
  ...initialState,

  setRoom: (room: GameRoom | null) => {
    set({ currentRoom: room });
  },

  setCard: (card: string[][], marked: boolean[][]) => {
    set({
      myCard: {
        grid: card,
        marked,
      },
    });
  },

  markCell: (row: number, col: number) => {
    const { myCard } = get();
    if (!myCard) return;

    const newMarked = myCard.marked.map((r, ri) =>
      r.map((cell, ci) => (ri === row && ci === col ? true : cell))
    );

    set({
      myCard: {
        ...myCard,
        marked: newMarked,
      },
    });
  },

  addCalledItem: (item: string) => {
    set((state) => ({
      calledItems: [...state.calledItems, item],
      currentCall: item,
    }));
  },

  setPlayers: (players: GamePlayer[]) => {
    set({ players });
  },

  setWinner: (player: GamePlayer) => {
    set({ winner: player, gameStatus: 'finished' });
  },

  setGameStatus: (status: GameStatus) => {
    set({ gameStatus: status });
  },

  setTimeToStart: (seconds: number) => {
    set({ timeToStart: seconds });
  },

  reset: () => {
    set({ ...initialState });
  },
}));
