export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export interface PlayerStats {
  gamesPlayed: number;
  impostorWins: number;
  civilWins: number;
  correctVotes: number;
  wordGuesses: number;
  zeroVotesWins: number;
  timesEliminatedBy: Record<string, number>; // Tracker for Rivals
}

export type League = 'Bronze' | 'Prata' | 'Ouro' | 'Platina' | 'Diamante';

export interface Player {
  id: string;
  name: string;
  photo: string | null;
  avatarConfig?: {
    seed: string;
    topType?: string;
    accessoriesType?: string;
    hairColor?: string;
    facialHairType?: string;
    clotheType?: string;
    eyeType?: string;
    mouthType?: string;
    skinColor?: string;
  };
  xp: number;
  level: number;
  league: League;
  wins: number;
  losses: number;
  streak: number; // Positive for wins, negative for losses
  titles: string[];
  currentTitle: string;
  history: ('W' | 'L')[];
  customization: {
    nameColor?: string;
    frameColor?: string;
    avatarUrl?: string; // For custom photo
  };
  stats: PlayerStats;
  rivalId?: string | null;
  achievements: Achievement[];
}

export type GameMode = 'classico' | 'rapido' | 'hardcore' | 'caos' | 'duplo';

export type RandomEvent = 'silêncio' | 'dica-falsa' | 'confusão' | null;

export interface GameWord {
  word: string;
  hint: string;
  category: string;
  difficulty?: 'facil' | 'medio' | 'dificil';
}

export type Role = 'impostor' | 'civil' | 'detective';

export interface GameState {
  players: Player[];
  status: 'idle' | 'setup' | 'reveal' | 'playing' | 'voting' | 'guessing' | 'result';
  currentWord: GameWord | null;
  impostors: string[]; // IDs
  detective: string | null; // ID
  currentPlayerIdx: number;
  timer: number;
  mode: GameMode;
  randomEvent: RandomEvent;
  votes: Record<string, string>; // VoterID -> VotedID
  lastWords: string[];
  blacklist: string[];
  config: {
    discussionTime: number;
    impostorCount: number;
    hasDetective: boolean;
    categories: string[];
    showVotes: boolean;
    secretVoting: boolean;
    impostorSeesCategory: boolean;
    impostorSeesHint: boolean;
    impostorReceivesFalseHint: boolean;
    eventsEnabled: boolean;
  };
}
