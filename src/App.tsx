/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Settings, 
  Play, 
  History, 
  User, 
  X, 
  Plus, 
  Camera, 
  Clock, 
  ShieldCheck, 
  Briefcase,
  Zap,
  ChevronLeft,
  Search,
  Sparkles,
  Eye,
  EyeOff,
  Medal,
  Activity,
  Trash2,
  Edit2,
  Share2,
  Volume2,
  Vibrate,
  List,
  Shield,
  Check,
  Crown,
  Skull,
  Target,
  Mic,
  SkipForward,
  Hash,
  Lock,
  Palette,
  Instagram,
  Medal as MedalIcon
} from 'lucide-react';
import { Player, GameState, GameWord, Role, GameMode, Achievement, League, RandomEvent } from './types';
import { INITIAL_CATEGORIES, DEFAULT_WORDS, TITLES, ACHIEVEMENTS, UPDATE_LOGS } from './constants';
import { generateAIWords } from './services/aiService';

// --- UTILS ---
const playSound = (type: 'beep' | 'reveal' | 'win' | 'loss' | 'tension') => {
  try {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = context.createOscillator();
    const gain = context.createGain();
    
    osc.connect(gain);
    gain.connect(context.destination);
    
    const startTime = context.currentTime;
    
    if (type === 'beep') {
      osc.frequency.setValueAtTime(880, startTime);
      gain.gain.setValueAtTime(0.1, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);
      osc.start(startTime);
      osc.stop(startTime + 0.1);
    } else if (type === 'reveal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, startTime);
      osc.frequency.exponentialRampToValueAtTime(880, startTime + 0.5);
      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.5);
      osc.start(startTime);
      osc.stop(startTime + 0.5);
    } else if (type === 'win') {
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        const o = context.createOscillator();
        const g = context.createGain();
        o.connect(g);
        g.connect(context.destination);
        o.frequency.setValueAtTime(freq, startTime + i * 0.1);
        g.gain.setValueAtTime(0.1, startTime + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.01, startTime + i * 0.1 + 0.2);
        o.start(startTime + i * 0.1);
        o.stop(startTime + i * 0.1 + 0.2);
      });
    } else if (type === 'loss') {
      osc.frequency.setValueAtTime(200, startTime);
      osc.frequency.linearRampToValueAtTime(100, startTime + 0.5);
      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.linearRampToValueAtTime(0.01, startTime + 0.5);
      osc.start(startTime);
      osc.stop(startTime + 0.5);
    } else if (type === 'tension') {
      osc.frequency.setValueAtTime(440, startTime);
      gain.gain.setValueAtTime(0.05, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);
      osc.start(startTime);
      osc.stop(startTime + 0.1);
    }
  } catch (e) {
    console.warn("Audio Context not supported or allowed", e);
  }
};

const vibrate = (ms: number = 100) => {
  if (navigator.vibrate) navigator.vibrate(ms);
};

// --- COMPONENTS ---
const LeagueBadge = ({ league }: { league: League }) => {
  const configs = {
    'Bronze': { color: 'text-[#cd7f32]', icon: '🟤', bg: 'bg-[#cd7f32]/10' },
    'Prata': { color: 'text-[#c0c0c0]', icon: '⚪', bg: 'bg-[#c0c0c0]/10' },
    'Ouro': { color: 'text-[#ffd700]', icon: '🟡', bg: 'bg-[#ffd700]/10' },
    'Platina': { color: 'text-[#e5e4e2]', icon: '🔵', bg: 'bg-[#e5e4e2]/10' },
    'Diamante': { color: 'text-[#b9f2ff]', icon: '💎', bg: 'bg-[#b9f2ff]/20 shadow-[0_0_15px_rgba(185,242,255,0.3)]' }
  };
  const config = configs[league];
  return (
    <div className={`px-3 py-1 rounded-full ${config.bg} flex items-center gap-1.5 border border-white/5`}>
      <span className="text-xs">{config.icon}</span>
      <span className={`text-[10px] font-black uppercase tracking-widest ${config.color}`}>{league}</span>
    </div>
  );
};

export default function App() {
  // --- STATE ---
  const [players, setPlayers] = useState<Player[]>(() => {
    const saved = localStorage.getItem('fox_players');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migrate old players to V2
      return parsed.map((p: any) => ({
        ...p,
        losses: p.losses || 0,
        league: p.league || 'Bronze',
        streak: p.streak || 0,
        currentTitle: p.currentTitle || p.titles?.[0] || 'Novato',
        customization: p.customization || { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null },
        stats: {
          ...p.stats,
          gamesPlayed: p.stats?.gamesPlayed || 0,
          impostorWins: p.stats?.impostorWins || 0,
          civilWins: p.stats?.civilWins || 0,
          correctVotes: p.stats?.correctVotes || 0,
          wordGuesses: p.stats?.wordGuesses || 0,
          zeroVotesWins: p.stats?.zeroVotesWins || 0,
          timesEliminatedBy: p.stats?.timesEliminatedBy || {}
        },
        achievements: p.achievements || ACHIEVEMENTS.map(a => ({ ...a, unlocked: false }))
      }));
    }
    return [
      { id: '1', name: 'Raposa 1', photo: null, customization: { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null }, xp: 0, level: 1, league: 'Bronze', wins: 0, losses: 0, streak: 0, titles: ['Novato'], currentTitle: 'Novato', history: [], stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0, timesEliminatedBy: {} }, achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false })) },
      { id: '2', name: 'Raposa 2', photo: null, customization: { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null }, xp: 0, level: 1, league: 'Bronze', wins: 0, losses: 0, streak: 0, titles: ['Novato'], currentTitle: 'Novato', history: [], stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0, timesEliminatedBy: {} }, achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false })) },
      { id: '3', name: 'Raposa 3', photo: null, customization: { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null }, xp: 0, level: 1, league: 'Bronze', wins: 0, losses: 0, streak: 0, titles: ['Novato'], currentTitle: 'Novato', history: [], stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0, timesEliminatedBy: {} }, achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false })) }
    ];
  });

  const [screen, setScreen] = useState<'home' | 'setup' | 'match-config' | 'reveal' | 'playing' | 'voting' | 'guessing' | 'result' | 'leaderboard' | 'history' | 'ai-lab' | 'avatar-editor' | 'profile' | 'achievements' | 'update-logs' | 'admin-dashboard' | 'admin-login' | 'voting-results' | 'credits'>('home');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [passNext, setPassNext] = useState(false);
  const [customizingPlayerId, setCustomizingPlayerId] = useState<string | null>(null);
  const [comparingWithPlayerId, setComparingWithPlayerId] = useState<string | null>(null);
  const [rankTab, setRankTab] = useState<'geral' | 'impostor' | 'civil'>('geral');
  const [gameState, setGameState] = useState<Partial<GameState>>({
    mode: 'classico',
    randomEvent: null,
    votes: {},
    lastWords: [],
    blacklist: [],
    config: {
      discussionTime: 120,
      impostorCount: 1,
      hasDetective: false,
      categories: ['Objetos 📦'],
      showVotes: true,
      secretVoting: false,
      impostorSeesCategory: true,
      impostorSeesHint: true,
      eventsEnabled: true
    }
  });

  const [currentTurn, setCurrentTurn] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [revealMode, setRevealMode] = useState(false);
  const [protectionUp, setProtectionUp] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [customWordPool, setCustomWordPool] = useState<Record<string, GameWord[]>>(() => {
    const saved = localStorage.getItem('fox_word_pool');
    return saved ? JSON.parse(saved) : DEFAULT_WORDS;
  });

  // --- REFS ---
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // --- PERSISTENCE ---
  useEffect(() => {
    localStorage.setItem('fox_players', JSON.stringify(players));
  }, [players]);

  useEffect(() => {
    localStorage.setItem('fox_word_pool', JSON.stringify(customWordPool));
  }, [customWordPool]);

  // --- DATA MANAGEMENT ---
  const exportData = () => {
    const data = {
      players,
      customWordPool,
      gameState: { config: gameState.config }
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fox-app-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result as string);
        if (json.players) setPlayers(json.players);
        if (json.customWordPool) setCustomWordPool(json.customWordPool);
        if (json.gameState?.config) setGameState(prev => ({ ...prev, config: { ...prev.config, ...json.gameState.config } }));
        alert("SISTEMA RESTAURADO: Dados importados com sucesso!");
      } catch (err) {
        alert("Erro ao importar arquivo. Certifique-se de que é um JSON válido.");
      }
    };
    reader.readAsText(file);
  };

  const resetRanking = () => {
    if (confirm("Deseja resetar todo o ranking e progresso dos jogadores?")) {
      setPlayers(prev => prev.map(p => ({
        ...p,
        xp: 0,
        level: 1,
        wins: 0,
        losses: 0,
        history: [],
        stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0 },
        titles: ['Novato'],
        currentTitle: 'Novato',
        achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false }))
      })));
    }
  };

  const resetWordPool = () => {
    if (confirm("Resetar biblioteca de palavras para o padrão? Isso apagará temas personalizados.")) {
      setCustomWordPool(DEFAULT_WORDS);
    }
  };

  // --- UTILS ---
  const addPlayer = () => {
    const newCount = players.length + 1;
    setPlayers([...players, { 
      id: Math.random().toString(36), 
      name: `Raposa ${newCount}`, 
      photo: null, 
      customization: { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null },
      xp: 0, 
      level: 1, 
      league: 'Bronze',
      wins: 0, 
      losses: 0,
      streak: 0,
      currentTitle: 'Novato',
      stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0, timesEliminatedBy: {} },
      achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false })),
      titles: ['Novato'], 
      history: [] 
    }]);
  };

  const updatePlayerName = (id: string, name: string) => {
    setPlayers(players.map(p => p.id === id ? { ...p, name } : p));
  };

  const removePlayer = (id: string) => {
    if (players.length > 3) setPlayers(players.filter(p => p.id !== id));
  };

  const toggleCategory = (cat: string) => {
    const current = gameState.config?.categories || [];
    const next = current.includes(cat) 
      ? (current.length > 1 ? current.filter(c => c !== cat) : current)
      : [...current, cat];
    setGameState({ ...gameState, config: { ...gameState.config!, categories: next } });
  };

  const getAvatarUrl = (player: Player) => {
    if (player.photo) return player.photo;
    const config = player.avatarConfig || { seed: player.id };
    const params = new URLSearchParams({
      seed: config.seed,
      ...Object.fromEntries(Object.entries(config).filter(([k, v]) => k !== 'seed' && v))
    });
    return `https://api.dicebear.com/7.x/avataaars/svg?${params.toString()}`;
  };

  const AVATAR_OPTIONS = {
    topType: ['NoHair', 'Hat', 'WinterHat1', 'LongHairBigHair', 'LongHairBob', 'ShortHairTheCaesar', 'ShortHairDreads01'],
    accessoriesType: ['Blank', 'Kurt', 'Round', 'Sunglasses', 'Wayfarers'],
    clotheType: ['BlazerShirt', 'GraphicShirt', 'Hoodie', 'ShirtCrewNeck'],
    eyeType: ['Default', 'Hearts', 'Side', 'Squint', 'Wink'],
    mouthType: ['Default', 'Smile', 'Tongue', 'Twinkle'],
    skinColor: ['Pale', 'Light', 'Tanned', 'Brown', 'DarkBrown', 'Black']
  };

  const updateAvatarConfig = (playerId: string, key: string, value: string) => {
    setPlayers(prev => prev.map(p => {
      if (p.id === playerId) {
        return {
          ...p,
          avatarConfig: {
            seed: p.id,
            ...(p.avatarConfig || {}),
            [key]: value
          }
        };
      }
      return p;
    }));
  };

  const handleGenerateAI = async (theme: string) => {
    setAiGenerating(true);
    try {
      const words = await generateAIWords(theme);
      if (words.length > 0) {
        setCustomWordPool(prev => ({ ...prev, [theme]: words }));
        alert(`TEMA "${theme.toUpperCase()}" CRIADO!\n${words.length} palavras adicionadas à biblioteca.`);
      }
    } catch (error) {
      alert("Falha na conexão com Gemini. Verifique sua chave API.");
    } finally {
      setAiGenerating(false);
    }
  };

  // --- GAME LOGIC ---
  const startGame = () => {
    const cats = gameState.config?.categories || [];
    let pool: GameWord[] = [];
    cats.forEach(c => {
      if (customWordPool[c]) pool = [...pool, ...customWordPool[c]];
    });

    if (pool.length === 0) return alert("Nenhuma palavra encontrada nessas categorias!");

    // Anti-repetition logic
    let availableWords = pool.filter(w => !gameState.lastWords?.includes(w.word) && !gameState.blacklist?.includes(w.word));
    if (availableWords.length === 0) {
      availableWords = pool.filter(w => !gameState.blacklist?.includes(w.word)); // Try without lastWords if all were used
      if (availableWords.length === 0) return alert("Pânico! Todas as palavras dessa categoria estão na Blacklist!");
      setGameState(prev => ({ ...prev, lastWords: [] }));
    }

    const word = availableWords[Math.floor(Math.random() * availableWords.length)];
    const shuffed = [...players].sort(() => 0.5 - Math.random());
    
    // Game Modes Logic
    let impCount = gameState.config?.impostorCount || 1;
    let discTime = gameState.config?.discussionTime || 120;
    
    if (gameState.mode === 'rapido') discTime = 30;
    if (gameState.mode === 'duplo') impCount = 2;
    if (gameState.mode === 'caos') {
      impCount = Math.random() > 0.5 ? 1 : 2;
      discTime = Math.floor(Math.random() * 90) + 30;
    }

    // Random Events (15% chance in classic, 30% in chaos)
    const eventChance = gameState.mode === 'caos' ? 0.3 : 0.15;
    let event: RandomEvent = null;
    if (gameState.config?.eventsEnabled && Math.random() < eventChance) {
      const events: RandomEvent[] = ['silêncio', 'confusão'];
      event = events[Math.floor(Math.random() * events.length)];
    }

    const impIds = shuffed.slice(0, impCount).map(p => p.id);
    const detId = gameState.config?.hasDetective ? shuffed.find(p => !impIds.includes(p.id))?.id : null;

    setGameState(prev => ({
      ...prev,
      status: 'reveal',
      currentWord: word,
      impostors: impIds,
      detective: detId || undefined,
      currentPlayerIdx: 0,
      timer: discTime,
      randomEvent: event,
      votes: {},
      lastWords: Array.from(new Set([...(prev.lastWords || []), word.word])).slice(-15)
    }));
    setCurrentTurn(0);
    setProtectionUp(true);
    setScreen('reveal');
  };

  const handleRevealNext = () => {
    if (revealMode) return;
    if (currentTurn < players.length - 1) {
      setCurrentTurn(currentTurn + 1);
      setProtectionUp(true);
      setPassNext(true); // Large next player announcement
      playSound('reveal');
    } else {
      setCurrentTurn(0);
      setTimeLeft(gameState.timer || 120);
      setScreen('game-summary'); // Go to summary before playing
    }
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 10) {
          playSound('tension');
          if (prev <= 5) vibrate(200);
        }
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setScreen('voting');
          playSound('beep');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const [votingTurn, setVotingTurn] = useState(0);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);

  const handleVoteSelection = (votedId: string) => {
    setSelectedVote(votedId);
    vibrate(50);
  };

  const confirmVote = () => {
    if (!selectedVote) return;
    const voter = players[votingTurn];
    setGameState(prev => ({
      ...prev,
      votes: { ...(prev.votes || {}), [voter.id]: selectedVote }
    }));
    
    if (votingTurn < players.length - 1) {
      setVotingTurn(votingTurn + 1);
      setSelectedVote(null);
      setProtectionUp(true);
    } else {
      processVotes();
    }
  };

  const processVotes = () => {
    setScreen('voting-results');
  };

  const skipToVoting = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setVotingTurn(0);
    setGameState(prev => ({ ...prev, votes: {} }));
    setScreen('voting');
  };

  const handleRevealElimination = () => {
    const counts: Record<string, number> = {};
    Object.values(gameState.votes || {}).forEach(vid => {
      const id = vid as string;
      counts[id] = (counts[id] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const winnerId = sorted[0]?.[0];

    if (!winnerId) return;

    const isImpostor = gameState.impostors?.includes(winnerId);
    if (isImpostor) {
      setPlayers(prev => prev.map(p => {
        if (!gameState.impostors?.includes(p.id)) {
          return { ...p, stats: { ...p.stats, correctVotes: (p.stats.correctVotes || 0) + 1 } };
        }
        return p;
      }));
      playSound('reveal');
      setScreen('guessing');
    } else {
      playSound('loss');
      endGame('impostor', "O civil foi eliminado! O Impostor venceu!");
    }
  };

  const handleGuess = (word: string) => {
    const correct = word.toLowerCase().trim() === gameState.currentWord?.word.toLowerCase().trim();
    endGame(correct ? 'impostor' : 'civil', correct ? "O Impostor adivinhou a palavra!" : "O Impostor errou a palavra!", correct);
  };

  const endGame = (winner: 'impostor' | 'civil', message: string, isCorrectGuess: boolean = false) => {
    setGameState({ ...gameState, status: 'result' });
    setScreen('result');
    if (winner === 'impostor') playSound('loss'); else playSound('win');

    setPlayers(prev => prev.map(p => {
      const isImp = gameState.impostors?.includes(p.id);
      const win = (winner === 'impostor' && isImp) || (winner === 'civil' && !isImp);
      
      const xpGain = win ? 300 : -150;
      const newXp = Math.max(0, p.xp + xpGain);
      
      // League calculation
      let newLeague: 'Bronze' | 'Prata' | 'Ouro' | 'Platina' | 'Diamante' = 'Bronze';
      if (newXp > 15000) newLeague = 'Diamante';
      else if (newXp > 7000) newLeague = 'Platina';
      else if (newXp > 3000) newLeague = 'Ouro';
      else if (newXp > 1000) newLeague = 'Prata';

      const newLevel = Math.floor(newXp / 500) + 1;
      const history = [...p.history, win ? 'W' as const : 'L' as const].slice(-10);
      
      // Streak Calculation
      let newStreak = win ? (p.streak > 0 ? p.streak + 1 : 1) : (p.streak < 0 ? p.streak - 1 : -1);

      const newStats = {
        ...p.stats,
        gamesPlayed: (p.stats.gamesPlayed || 0) + 1,
        impostorWins: (p.stats.impostorWins || 0) + (isImp && win ? 1 : 0),
        civilWins: (p.stats.civilWins || 0) + (!isImp && win ? 1 : 0),
        wordGuesses: (p.stats.wordGuesses || 0) + (isImp && isCorrectGuess ? 1 : 0)
      };

      // Rival Calculation (who eliminated this player this game)
      const counts: Record<string, number> = {};
      Object.values(gameState.votes || {}).forEach(vid => {
        const id = vid as string;
        counts[id] = (counts[id] || 0) + 1;
      });
      const sortedEliminated = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      const eliminatedId = sortedEliminated[0]?.[0];
      
      const updatedTimesEliminatedBy: Record<string, number> = { ...p.stats.timesEliminatedBy };
      if (eliminatedId === p.id) {
        // Find everyone who voted for p
        Object.entries(gameState.votes || {}).forEach(([voterId, votedId]) => {
          if (votedId === p.id) {
            updatedTimesEliminatedBy[voterId] = (updatedTimesEliminatedBy[voterId] || 0) + 1;
          }
        });
      }

      // New stats with rivals
      const finalStats = { ...newStats, timesEliminatedBy: updatedTimesEliminatedBy };

      // Identify Rival
      let newRivalId = p.rivalId;
      const rivalEntries = Object.entries(updatedTimesEliminatedBy).sort((a, b) => b[1] - a[1]);
      if (rivalEntries.length > 0 && rivalEntries[0][1] >= 2) {
        newRivalId = rivalEntries[0][0];
      }

      const newAchievements = p.achievements.map(a => {
        if (a.unlocked) return a;
        if (a.id === '10_imp_hits' && finalStats.correctVotes >= 10) return { ...a, unlocked: true };
        if (a.id === '5_imp_wins' && finalStats.impostorWins >= 5) return { ...a, unlocked: true };
        if (a.id === '20_games' && finalStats.gamesPlayed >= 20) return { ...a, unlocked: true };
        if (a.id === 'guess_word' && finalStats.wordGuesses >= 1) return { ...a, unlocked: true };
        return a;
      });

      return {
        ...p,
        xp: newXp,
        level: newLevel,
        league: newLeague,
        wins: win ? p.wins + 1 : p.wins,
        losses: !win ? p.losses + 1 : p.losses,
        streak: newStreak,
        history,
        stats: finalStats,
        rivalId: newRivalId,
        achievements: newAchievements,
        titles: Array.from(new Set([...p.titles, TITLES[Math.min(newLevel - 1, TITLES.length - 1)]]))
      };
    }));
  };

  // --- AI FEATURES ---
  const shareResult = () => {
    const msg = `Fulano era o impostor 🦊. A palavra era: ${gameState.currentWord?.word}. Jogue Fox Impostor também!`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const addWordToCategory = (cat: string, word: string, hint: string) => {
    setCustomWordPool(prev => ({
      ...prev,
      [cat]: [...(prev[cat] || []), { word, hint, category: cat, difficulty: 'facil' }]
    }));
  };

  const removeWordFromCategory = (cat: string, wordStr: string) => {
    setCustomWordPool(prev => ({
      ...prev,
      [cat]: prev[cat].filter(w => w.word !== wordStr)
    }));
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa] font-sans selection:bg-orange-500/30 overflow-x-hidden relative">
      {/* Dynamic Background */}
      <div className="fixed inset-0 pointer-events-none opacity-20">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-orange-600 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-amber-800 rounded-full blur-[100px]" />
      </div>

      <main className="container mx-auto max-w-lg px-6 py-12 relative z-10 min-h-screen flex flex-col">
        {/* Global Navigation - Home Only */}
        {screen === 'home' && (
          <>
            <div className="absolute top-0 left-0 p-6">
              <a 
                href="https://instagram.com/jaoxx_99" 
                target="_blank" 
                rel="noreferrer"
                className="p-3 bg-[#2d1a04] border border-white/5 rounded-2xl text-gray-400 hover:text-pink-500 hover:border-pink-500/30 transition-all flex items-center gap-2 group"
              >
                <Instagram size={20} />
                <span className="text-[10px] font-black uppercase tracking-widest hidden group-hover:block transition-all">Criador</span>
              </a>
            </div>
            <div className="absolute top-0 right-0 p-6 flex gap-3">
             <button 
              onClick={() => setScreen('match-config')}
              className="p-3 bg-[#18181b] border border-white/5 rounded-2xl text-gray-400 hover:text-orange-500 hover:border-orange-500/30 transition-all"
            >
              <Settings size={20} />
            </button>
            <button 
              onClick={() => setScreen('admin-login')}
              className="p-3 bg-[#18181b] border border-white/5 rounded-2xl text-gray-400 hover:text-orange-500 hover:border-orange-500/30 transition-all"
            >
              <Shield size={20} />
            </button>
          </div>
          </>
        )}

        <AnimatePresence mode="wait">
          
          {/* HOME SCREEN */}
          {screen === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center text-center space-y-12 py-12"
            >
              <div className="space-y-1">
                <h1 className="text-5xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400">
                  FOX IMPOSTOR
                </h1>
                <p className="text-[10px] font-black text-orange-500 uppercase tracking-[0.4em] opacity-80">V2.0 Oficial</p>
              </div>
              
              {/* Status Bar */}
              <div className="flex gap-2 w-full justify-center">
                 <div className="px-4 py-2 bg-[#18181b] rounded-2xl border border-white/5 flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Última Partida:</span>
                    {players[0]?.history?.length > 0 ? (
                      <span className={`text-[10px] font-black uppercase tracking-widest ${players[0].history[players[0].history.length - 1] === 'W' ? 'text-green-500' : 'text-red-500'}`}>
                        {players[0].history[players[0].history.length - 1] === 'W' ? 'Vitória 🟢' : 'Derrota 🔴'}
                      </span>
                    ) : (
                      <span className="text-[10px] font-black text-gray-700 uppercase tracking-widest">Nenhuma ⚪</span>
                    )}
                 </div>
              </div>

              <div className="w-full space-y-3 pt-4">
                <button 
                  onClick={() => setScreen('setup')}
                  className="w-full py-5 bg-orange-500 hover:bg-orange-400 text-black font-black rounded-3xl shadow-[0_10px_40px_-5px_rgba(249,115,22,0.3)] transition-all active:scale-95 flex items-center justify-center gap-3"
                >
                  <Play size={24} fill="currentColor" /> INICIAR CAÇADA
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => {
                        vibrate(50);
                        setScreen('match-config');
                    }}
                    className="py-4 bg-[#2d1a04] border border-white/5 hover:border-orange-500/50 rounded-3xl flex items-center justify-center gap-2 transition-all group"
                  >
                    <Settings size={18} className="text-orange-500 group-hover:rotate-45 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Configurar</span>
                  </button>
                  <button 
                    onClick={() => {
                        vibrate(50);
                        setScreen('leaderboard');
                    }}
                    className="py-4 bg-[#2d1a04] border border-white/5 hover:border-blue-500/50 rounded-3xl flex items-center justify-center gap-2 transition-all group"
                  >
                    <User size={18} className="text-blue-500 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Perfis</span>
                  </button>
                </div>
              </div>

              {/* Ranking on Home Screen */}
              <div className="w-full space-y-4 pb-12">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><Trophy size={14} /> FOX ELITE</h3>
                  <button onClick={() => setScreen('leaderboard')} className="text-[10px] font-black text-orange-500 uppercase tracking-widest hover:underline">Ver Todos</button>
                </div>
                <div className="bg-[#18181b] rounded-[40px] border border-white/5 overflow-hidden">
                  <div className="divide-y divide-white/5">
                    {players
                      .sort((a, b) => (b.xp || 0) - (a.xp || 0))
                      .slice(0, 3)
                      .map((p, i) => (
                        <div key={p.id} className="p-4 flex items-center gap-4 group">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm ${
                            i === 0 ? 'bg-yellow-500 text-black shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 
                            i === 1 ? 'bg-gray-400 text-black' : 
                            'bg-orange-900/50 text-orange-500'
                          }`}>
                            {i + 1}
                          </div>
                          <div className="w-10 h-10 rounded-xl bg-gray-900 overflow-hidden border-2 border-white/5">
                            <img src={getAvatarUrl(p)} className="w-full h-full object-cover" alt={p.name} />
                          </div>
                          <div className="flex-1 text-left">
                            <p className="text-sm font-black text-white group-hover:text-orange-500 transition-colors" style={{ color: p.customization?.nameColor }}>{p.name}</p>
                            <div className="flex items-center gap-2">
                               <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest leading-none">{p.currentTitle}</p>
                               <LeagueBadge league={p.league} />
                            </div>
                          </div>
                          <div className="text-right">
                             <p className="text-xs font-black text-white">{p.xp} <span className="text-[8px] text-gray-600">XP</span></p>
                             {p.streak !== 0 && (
                               <p className={`text-[8px] font-bold ${p.streak > 0 ? 'text-orange-500' : 'text-red-500'} italic`}>
                                 {p.streak > 0 ? `${p.streak} Vitórias 🔥` : `${Math.abs(p.streak)} Derrotas 💀`}
                               </p>
                             )}
                          </div>
                        </div>
                    ))}
                  </div>
                </div>
              </div>

              <footer className="pt-8 flex flex-col items-center gap-4 opacity-30">
                 <button onClick={() => setScreen('credits')} className="text-[8px] font-black uppercase tracking-[0.4em] hover:text-orange-500 transition-colors">Créditos de Produção</button>
                 <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.2em]"><ShieldCheck size={10} /> Fox System Secure V2</span>
              </footer>
            </motion.div>
          )}

          {/* SETUP SCREEN */}
          {screen === 'setup' && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="space-y-8 pb-20"
            >
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400">
                  <ChevronLeft size={24} />
                </button>
                <h2 className="text-2xl font-black tracking-tight">CONFIGURAÇÕES</h2>
                <button 
                  onClick={() => setScreen('match-config')}
                  className="p-3 bg-[#2d1a04] border border-white/5 rounded-2xl text-gray-400 hover:text-orange-500 hover:border-orange-500/30 transition-all"
                >
                  <Settings size={20} />
                </button>
              </div>

              {/* Players Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><User size={16} /> Alcatéia</h3>
                  <span className="text-xs text-orange-500 font-bold">{players.length} Jogadores</span>
                </div>
                <div className="space-y-3">
                  {players.map((p, idx) => (
                    <motion.div 
                      key={p.id} 
                      layout
                      className="group flex items-center gap-4 bg-[#1d1d20] p-3 pr-5 rounded-2xl border border-white/5 hover:border-white/10 transition-colors"
                    >
                      <div 
                        onClick={() => {
                          const action = confirm("Escolha uma opção:\n\n[OK] Selecionar Avatar Animado\n[Cancelar] Usar Link de Foto da Net");
                          if(action) {
                            setCustomizingPlayerId(p.id);
                            setScreen('avatar-editor');
                          } else {
                            const url = prompt("📸 Mudar Foto:\n\nCole o link de uma imagem da internet para usar:");
                            if(url !== null) {
                              setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, photo: url || null } : x));
                            }
                          }
                        }}
                        className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500/20 to-orange-500/5 flex items-center justify-center text-orange-500 relative overflow-hidden cursor-pointer hover:scale-110 transition-all group/avatar shadow-lg"
                      >
                        <img src={getAvatarUrl(p)} className="w-full h-full object-cover transition-transform group-hover/avatar:scale-125" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center transition-opacity">
                          <Camera size={16} className="text-white" />
                        </div>
                        <div className="absolute inset-0 border border-orange-500/20 rounded-xl" />
                      </div>
                      <input 
                        type="text" 
                        value={p.name}
                        onChange={(e) => updatePlayerName(p.id, e.target.value)}
                        className="bg-transparent border-none outline-none font-bold flex-1 text-sm focus:text-orange-400 transition-colors"
                      />
                      <button onClick={() => removePlayer(p.id)} className="text-gray-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                        <X size={18} />
                      </button>
                    </motion.div>
                  ))}
                  <button 
                    onClick={addPlayer}
                    className="w-full py-4 border-2 border-dashed border-white/5 hover:border-white/10 rounded-2xl text-gray-600 font-bold text-sm transition-all"
                  >
                    + ADICIONAR RAPOSA
                  </button>
                </div>
              </div>

              {/* Modos de Jogo Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><Zap size={16} /> Modo de Jogo</h3>
                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                  {[
                    { id: 'classico', name: 'Clássico', desc: 'Regras normais' },
                    { id: 'rapido', name: 'Rápido', desc: '30s de debate' },
                    { id: 'hardcore', name: 'Hardcore', desc: 'Sem dica p/ Impostor' },
                    { id: 'duplo', name: 'Duplo', desc: '2 Impostores fixos' },
                    { id: 'caos', name: 'Caos', desc: 'Regras aleatórias' }
                  ].map(m => (
                    <button 
                      key={m.id}
                      onClick={() => setGameState({ ...gameState, mode: m.id as GameMode })}
                      className={`flex-shrink-0 px-6 py-4 rounded-2xl border transition-all text-left ${
                        gameState.mode === m.id 
                          ? 'bg-orange-500 text-black border-orange-500' 
                          : 'bg-[#18181b] border-white/5 text-gray-500'
                      }`}
                    >
                      <p className="text-xs font-black uppercase tracking-widest">{m.name}</p>
                      <p className={`text-[10px] font-bold ${gameState.mode === m.id ? 'text-black/60' : 'text-gray-600'}`}>{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><Briefcase size={16} /> Temas</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {Object.keys(customWordPool).map(cat => (
                    <button 
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`p-4 rounded-2xl border transition-all text-sm font-bold flex items-center justify-between ${
                        gameState.config?.categories.includes(cat) 
                          ? 'bg-orange-500/10 border-orange-500 text-orange-500' 
                          : 'bg-[#18181b] border-white/5 text-gray-500 hover:border-white/20'
                      }`}
                    >
                      {cat}
                      {gameState.config?.categories.includes(cat) && <Zap size={14} fill="currentColor" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Settings Section */}
              <div className="bg-[#2d1a04] p-6 rounded-3xl border border-white/5 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black">Tempo de Discussão</p>
                    <p className="text-xs text-gray-500 font-medium">Cronômetro de debates</p>
                  </div>
                  <select 
                    value={gameState.config?.discussionTime}
                    onChange={(e) => setGameState({...gameState, config: { ...gameState.config!, discussionTime: parseInt(e.target.value)}})}
                    className="bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-xs font-bold outline-none ring-orange-500 focus:ring-1"
                  >
                    <option value={30}>30 Seg</option>
                    <option value={60}>1 Min</option>
                    <option value={120}>2 Min</option>
                    <option value={300}>5 Min</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black">Revelar Votos</p>
                    <p className="text-xs text-gray-500 font-medium">Mostra quem votou em quem</p>
                  </div>
                  <button 
                    onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, showVotes: !prev.config?.showVotes } }))}
                    className={`w-12 h-6 rounded-full transition-all relative ${gameState.config?.showVotes ? 'bg-orange-500' : 'bg-gray-800'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${gameState.config?.showVotes ? 'right-1' : 'left-1'}`} />
                  </button>
                </div>

                {/* New Impostor Settings */}
                <div className="pt-4 border-t border-white/5 space-y-4">
                  <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Ajustes do Impostor</h4>
                  
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-400 uppercase">Impostor vê categoria</p>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorSeesCategory: !prev.config?.impostorSeesCategory } }))}
                      className={`w-10 h-5 rounded-full relative transition-all ${gameState.config?.impostorSeesCategory ? 'bg-blue-500' : 'bg-gray-800'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${gameState.config?.impostorSeesCategory ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-400 uppercase">Impostor vê dica</p>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorSeesHint: !prev.config?.impostorSeesHint } }))}
                      className={`w-10 h-5 rounded-full relative transition-all ${gameState.config?.impostorSeesHint ? 'bg-blue-500' : 'bg-gray-800'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${gameState.config?.impostorSeesHint ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-400 uppercase">Dica Falsa Automática</p>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorReceivesFalseHint: !prev.config?.impostorReceivesFalseHint } }))}
                      className={`w-10 h-5 rounded-full relative transition-all ${gameState.config?.impostorReceivesFalseHint ? 'bg-blue-500' : 'bg-gray-800'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${gameState.config?.impostorReceivesFalseHint ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black">Modo Detetive</p>
                    <p className="text-xs text-gray-500 font-medium">Um civil sabe quem é o aliado</p>
                  </div>
                  <button 
                    onClick={() => setGameState({...gameState, config: { ...gameState.config!, hasDetective: !gameState.config?.hasDetective}})}
                    className={`w-12 h-6 rounded-full transition-all relative ${gameState.config?.hasDetective ? 'bg-orange-500' : 'bg-gray-800'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${gameState.config?.hasDetective ? 'right-1' : 'left-1'}`} />
                  </button>
                </div>
              </div>

              <button 
                onClick={startGame}
                className="w-full py-5 bg-white text-black font-black rounded-3xl transition-all active:scale-95 shadow-xl"
              >
                COMEÇAR JOGO
              </button>
            </motion.div>
          )}

          {/* REVEAL SCREEN */}
          {screen === 'reveal' && (
            <motion.div 
              key="reveal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center min-h-[80vh] px-6"
            >
              {passNext ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="fixed inset-0 bg-black z-[100] flex flex-col items-center justify-center p-12 text-center"
                  >
                    <div className="space-y-8">
                       <motion.div 
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="w-24 h-24 bg-orange-500 rounded-[30px] mx-auto flex items-center justify-center shadow-2xl"
                       >
                         <Vibrate size={48} className="text-black" />
                       </motion.div>
                       <div className="space-y-2">
                        <p className="text-orange-500 font-black text-xs tracking-[10px] uppercase">Passe o Celular</p>
                        <h2 className="text-5xl font-black tracking-tighter uppercase whitespace-pre-wrap">
                          {players[currentTurn]?.name}
                        </h2>
                       </div>
                       <button 
                        onClick={() => {
                            vibrate(100);
                            setPassNext(false);
                        }}
                        className="px-12 py-6 bg-white text-black font-black rounded-full text-sm uppercase tracking-widest active:scale-95 transition-all shadow-2xl shadow-white/10"
                       >
                         ESTOU COM O CELULAR
                       </button>
                    </div>
                  </motion.div>
              ) : protectionUp ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="w-full text-center space-y-8"
                >
                  <div className="w-40 h-40 bg-orange-500 rounded-full mx-auto flex items-center justify-center shadow-[0_0_80px_rgba(249,115,22,0.3)]">
                    <ShieldCheck size={80} className="text-black" />
                  </div>
                  <div className="space-y-4">
                    <h2 className="text-3xl font-black tracking-tight" style={{ color: players[currentTurn].customization?.nameColor }}>{players[currentTurn].name}</h2>
                    <p className="text-gray-500 font-bold text-sm px-8">Identidade Protegida. Desbloqueie para ver sua palavra secreta.</p>
                  </div>
                  <button 
                    onClick={() => setProtectionUp(false)}
                    className="px-12 py-5 bg-[#18181b] border border-white/10 rounded-full font-black text-xs uppercase tracking-[3px] hover:border-orange-500 transition-all"
                  >
                    IDENTIFICAR AGENTE
                  </button>
                </motion.div>
              ) : (
                <div className="w-full space-y-10">
                   <div className="relative w-full h-[400px] bg-[#000] border-2 border-orange-500/50 rounded-[40px] overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-b from-orange-500/10 to-transparent" />
                      
                      {/* Scan Line Animation */}
                      <motion.div 
                        animate={{ top: ['0%', '100%', '0%'] }}
                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                        className="absolute left-0 right-0 h-1 bg-orange-500 shadow-[0_0_15px_#f97316] z-10"
                      />

                      <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                        {!revealMode ? (
                          <div className="space-y-6">
                            <EyeOff size={60} className="mx-auto text-gray-700" />
                            <h3 className="text-2xl font-black uppercase tracking-widest text-[#222]">Confidencial</h3>
                            <p className="text-xs font-bold text-[#333]">SEGURE O BOTÃO ABAIXO PARA REVELAR</p>
                          </div>
                        ) : (
                          <motion.div 
                            initial={{ opacity: 0, filter: 'blur(10px)' }}
                            animate={{ opacity: 1, filter: 'blur(0px)' }}
                            className="space-y-4"
                          >
                            <h4 className="text-orange-500 text-xs font-black tracking-[4px] uppercase">
                              {gameState.impostors?.includes(players[currentTurn].id) ? '☢️ ALVO DETECTADO' : '🛡️ AGENTE CIVIL'}
                            </h4>
                            <h2 className="text-6xl font-black tracking-tighter">
                              {gameState.impostors?.includes(players[currentTurn].id) ? 'IMPOSTOR' : 'CIVIL'}
                            </h2>
                            {gameState.impostors?.includes(players[currentTurn].id) ? (
                              <div className="pt-8 space-y-4">
                                {gameState.config?.impostorSeesCategory && (
                                  <div>
                                    <p className="text-gray-400 text-[10px] font-black uppercase mb-1">CATEGORIA OBSERVADA:</p>
                                    <p className="text-lg font-bold">{gameState.currentWord?.category}</p>
                                  </div>
                                )}
                                <div>
                                  <p className="text-gray-400 text-[10px] font-black uppercase mb-2">DICA FARO:</p>
                                  <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl">
                                    <p className="text-xl font-bold italic text-white">
                                      {gameState.mode === 'hardcore' ? '??? (Misterioso)' : 
                                       (!gameState.config?.impostorSeesHint ? 'BLOQUEADO PELA ALCATÉIA' : 
                                        `"${gameState.currentWord?.hint}"`)
                                      }
                                    </p>
                                    {gameState.config?.impostorReceivesFalseHint && (
                                      <p className="text-[10px] font-black text-red-500 mt-2 uppercase tracking-widest">Cuidado: Pode ser falsa</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="pt-8 space-y-4">
                                <div>
                                  <p className="text-gray-400 text-[10px] font-black tracking-[2px] uppercase mb-1">CATEGORIA:</p>
                                  <p className="text-lg font-bold">{gameState.randomEvent === 'confusão' ? 'SISTEMA EM COLAPSO' : gameState.currentWord?.category}</p>
                                </div>
                                <div className="bg-white text-black p-6 rounded-3xl translate-y-4 scale-110 shadow-2xl">
                                  <p className="text-[10px] font-black tracking-[2px] opacity-40 mb-1">PALAVRA-CHAVE</p>
                                  <p className="text-3xl font-black">{gameState.currentWord?.word.toUpperCase()}</p>
                                </div>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </div>
                   </div>

                   <div className="flex flex-col gap-4">
                      <button 
                         onMouseDown={() => { vibrate(20); setRevealMode(true); }}
                         onMouseUp={() => setRevealMode(false)}
                         onTouchStart={() => { vibrate(20); setRevealMode(true); }}
                         onTouchEnd={() => setRevealMode(false)}
                         className="w-full py-8 bg-[#18181b] border-2 border-white/5 active:border-orange-500 rounded-3xl flex flex-col items-center justify-center gap-2 transition-all active:bg-orange-500/5 select-none"
                      >
                        <Eye size={24} className={revealMode ? 'text-orange-500' : 'text-gray-500'} />
                        <span className="text-[10px] font-black uppercase tracking-[3px]">Manter para Revelar</span>
                      </button>

                      <button 
                        onClick={handleRevealNext}
                        className="w-full py-5 bg-white text-black font-black rounded-3xl shadow-xl transition-all active:scale-95"
                      >
                        CONFIRMAR E PASSAR
                      </button>
                   </div>
                </div>
              )}
            </motion.div>
          )}

          {/* GAME SUMMARY SCREEN */}
          {screen === 'game-summary' && (
            <motion.div 
              key="game-summary"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-10 py-10"
            >
              <div className="text-center space-y-2">
                <p className="text-xs font-black text-orange-500 tracking-[5px] uppercase italic">Briefing de Missão</p>
                <h2 className="text-4xl font-black">RESUMO DA CAÇA</h2>
              </div>

              <div className="bg-[#2d1a04] p-8 rounded-[40px] border border-white/5 space-y-6 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4">
                   <ShieldCheck className="text-white/5 w-24 h-24 rotate-12" />
                </div>
                
                <div className="space-y-4 relative z-10">
                   <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Total de Jogadores</p>
                      <p className="text-xl font-black">{players.length}</p>
                   </div>
                   <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest text-red-500">Invasores Detectados</p>
                      <p className="text-xl font-black text-red-500">{gameState.config?.impostorCount}</p>
                   </div>
                   <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Tempo de Debate</p>
                      <p className="text-xl font-black">{gameState.config?.discussionTime}s</p>
                   </div>
                   <div className="flex items-center justify-between">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Evento de Campo</p>
                      <p className="text-sm font-black italic">{gameState.randomEvent ? gameState.randomEvent.toUpperCase() : 'NENHUM'}</p>
                   </div>
                </div>
              </div>

              <div className="space-y-3">
                 <p className="text-[9px] font-black text-center text-gray-600 uppercase tracking-[4px]">A alcatéia está pronta?</p>
                 <button 
                  onClick={() => {
                    setScreen('playing');
                    startTimer();
                  }}
                  className="w-full py-6 bg-white text-black font-black rounded-3xl shadow-[0_15px_40px_rgba(255,255,255,0.1)] active:scale-95 transition-all text-sm tracking-[5px] uppercase"
                 >
                  INICIAR DEBATE
                </button>
              </div>
            </motion.div>
          )}

          {/* PLAYING SCREEN */}
          {screen === 'playing' && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center space-y-6 py-6"
            >
              {/* Visual Timer Bar */}
              <div className="w-full h-2 bg-[#18181b] rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  className={`h-full ${timeLeft <= 10 ? 'bg-red-500' : 'bg-orange-500'}`}
                  initial={{ width: '100%' }}
                  animate={{ width: `${(timeLeft / (gameState.timer || 120)) * 100}%` }}
                  transition={{ duration: 1, ease: "linear" }}
                />
              </div>

              <div className="text-center space-y-1">
                <p className={`text-[10px] font-black tracking-[5px] uppercase transition-colors ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-orange-500'}`}>
                  {timeLeft <= 10 ? 'FECHAMENTO IMINENTE' : 'Fase de Debates'}
                </p>
                <h2 className="text-3xl font-black">QUEM É A FRAUDE?</h2>
              </div>

              {/* Speaker Highlight */}
              <div className="w-full bg-[#18181b] p-6 rounded-[32px] border border-white/5 flex items-center justify-between group">
                <div className="flex items-center gap-4">
                   <div className="relative">
                      <div className="w-14 h-14 rounded-2xl bg-gray-900 overflow-hidden border-2 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.2)]">
                         <img src={getAvatarUrl(players[gameState.currentPlayerIdx || 0])} className="w-full h-full object-cover" />
                      </div>
                      <div className="absolute -bottom-2 -right-2 bg-orange-500 text-black p-1 rounded-lg">
                         <Mic size={12} />
                      </div>
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Falando Agora:</p>
                      <p className="text-lg font-black italic">{players[gameState.currentPlayerIdx || 0]?.name}</p>
                   </div>
                </div>
                <button 
                  onClick={() => {
                    vibrate(10);
                    setGameState(prev => ({ ...prev, currentPlayerIdx: ((prev.currentPlayerIdx || 0) + 1) % players.length }));
                  }}
                  className="p-4 bg-white/5 rounded-2xl text-gray-400 active:bg-orange-500 active:text-black transition-all"
                >
                  <SkipForward size={20} />
                </button>
              </div>

              {gameState.randomEvent && (
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`w-full p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    gameState.randomEvent === 'silêncio' ? 'bg-red-500/10 border-red-500/30' : 
                    gameState.randomEvent === 'dica-falsa' ? 'bg-yellow-500/10 border-yellow-500/30' : 
                    'bg-blue-500/10 border-blue-500/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-black/20 flex items-center justify-center text-xl">
                      {gameState.randomEvent === 'silêncio' ? '🤫' : gameState.randomEvent === 'dica-falsa' ? '🤥' : '🌀'}
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Evento Ativo</p>
                      <p className="font-black text-xs uppercase">{gameState.randomEvent}</p>
                    </div>
                  </div>
                  <p className="text-[10px] font-bold italic opacity-40 max-w-[150px] text-right leading-tight">
                    {gameState.randomEvent === 'silêncio' ? 'Fale o mínimo possível. O silêncio é ouro.' : 
                     gameState.randomEvent === 'dica-falsa' ? 'O impostor recebeu uma pista que não existe.' : 
                     'A categoria foi ocultada para os civis.'}
                  </p>
                </motion.div>
              )}

              <div className="relative">
                <svg className="w-48 h-48 -rotate-90">
                  <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-white/5" />
                  <motion.circle 
                    cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="6" fill="transparent" 
                    strokeDasharray="553"
                    animate={{ 
                      strokeDashoffset: 553 - (553 * (timeLeft / (gameState.timer || 120))),
                      stroke: timeLeft <= 10 ? '#ef4444' : '#f97316'
                    }}
                    className="transition-colors duration-500" 
                  />
                </svg>
                <motion.div 
                  animate={timeLeft <= 10 ? { scale: [1, 1.1, 1], rotate: [0, 2, -2, 0] } : {}}
                  transition={{ repeat: Infinity, duration: 0.5 }}
                  className="absolute inset-0 flex flex-col items-center justify-center"
                >
                  <span className={`text-6xl font-black tracking-tighter transition-colors ${timeLeft <= 10 ? 'text-red-500' : 'text-white'}`}>
                    {timeLeft}
                  </span>
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none mt-1">SEGUNDOS</span>
                </motion.div>
              </div>

              <button 
                onClick={skipToVoting}
                className="w-full py-5 bg-[#18181b] border border-white/10 text-gray-500 font-black rounded-3xl active:bg-red-500 active:text-black active:border-red-500 transition-all text-xs uppercase tracking-widest"
              >
                PULAR PARA VOTAÇÃO
              </button>
            </motion.div>
          )}

          {/* VOTING SCREEN */}
          {screen === 'voting' && (
            <motion.div 
              key="voting"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center text-black font-black text-xl">
                    {votingTurn + 1}
                  </div>
                  <div>
                    <h2 className="text-2xl font-black">TURNO DE {players[votingTurn]?.name.toUpperCase()}</h2>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Escolha o seu suspeito</p>
                  </div>
                </div>
              </div>

              {protectionUp ? (
                <div className="bg-[#18181b] p-12 rounded-[40px] border border-white/5 text-center space-y-6">
                  <Shield size={60} className="mx-auto text-blue-500 animate-pulse" />
                  <h3 className="text-xl font-black italic">PASSE O CELULAR PARA {players[votingTurn]?.name}</h3>
                  <button 
                    onClick={() => setProtectionUp(false)}
                    className="w-full py-5 bg-white text-black font-black rounded-3xl"
                  >
                    ESTOU PRONTO
                  </button>
                </div>
              ) : (
                <div className="grid gap-3">
                  {players.filter(p => p.id !== players[votingTurn].id).map(p => (
                    <button 
                      key={p.id}
                      onClick={() => handleVoteSelection(p.id)}
                      className={`group p-5 rounded-3xl border transition-all flex items-center justify-between text-left ${
                        selectedVote === p.id 
                          ? 'bg-orange-500 border-orange-500' 
                          : 'bg-[#18181b] border-white/5 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl overflow-hidden ${selectedVote === p.id ? 'bg-black/20' : 'bg-gray-800'}`}>
                          <img src={getAvatarUrl(p)} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <p className={`font-black text-sm uppercase ${selectedVote === p.id ? 'text-black' : 'text-white'}`}>{p.name}</p>
                          <p className={`text-[10px] font-bold uppercase tracking-widest ${selectedVote === p.id ? 'text-black/50' : 'text-gray-600'}`}>{p.currentTitle}</p>
                        </div>
                      </div>
                      {selectedVote === p.id && <span className="text-black"><Check size={24} /></span>}
                    </button>
                  ))}

                  <button 
                    disabled={!selectedVote}
                    onClick={confirmVote}
                    className={`mt-4 w-full py-5 font-black rounded-3xl transition-all shadow-xl ${
                      selectedVote 
                        ? 'bg-white text-black translate-y-0 opacity-100' 
                        : 'bg-gray-800 text-gray-600 translate-y-4 opacity-0 pointer-events-none'
                    }`}
                  >
                    CONFIRMAR VOTO
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* VOTING RESULTS SCREEN (Lie Detected) */}
          {screen === 'voting-results' && (
            <motion.div key="vote-results" className="space-y-8 pb-12">
               <div className="text-center space-y-2">
                  <h2 className="text-4xl font-black">MENTIRA DETECTADA?</h2>
                  <p className="text-gray-500 text-sm font-bold uppercase tracking-widest">Apuração Final da Alcatéia</p>
               </div>

               <div className="space-y-4">
                  {(() => {
                    const counts: Record<string, number> = {};
                    Object.values(gameState.votes || {}).forEach(vid => {
                      const id = vid as string;
                      counts[id] = (counts[id] || 0) + 1;
                    });
                    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
                    const winnerId = sorted[0]?.[0];
                    const runnerUpId = sorted[1]?.[0];
                    
                    return (
                      <div className="space-y-6">
                        {players.map(p => {
                          const voteCount = counts[p.id] || 0;
                          const voters = Object.entries(gameState.votes || {})
                            .filter(([_, votedId]) => votedId === p.id)
                            .map(([voterId]) => players.find(v => v.id === voterId)?.name);

                          return (
                            <div 
                              key={p.id}
                              className={`p-6 rounded-[32px] border transition-all ${
                                p.id === winnerId ? 'bg-red-500/10 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)] scale-105' : 
                                p.id === runnerUpId ? 'bg-orange-500/5 border-orange-500/30' : 
                                'bg-[#18181b] border-white/5 opacity-60'
                              }`}
                            >
                               <div className="flex items-center justify-between mb-4">
                                  <div className="flex items-center gap-4">
                                     <div className="w-12 h-12 rounded-2xl overflow-hidden bg-gray-800 border-2 border-white/5">
                                        <img src={getAvatarUrl(p)} className="w-full h-full object-cover" />
                                     </div>
                                     <div>
                                        <p className="font-black text-sm uppercase">{p.name}</p>
                                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                          {p.id === winnerId ? 'O MAIS SUSPEITO' : p.id === runnerUpId ? 'NA MIRA' : 'POUCOS VOTOS'}
                                        </p>
                                     </div>
                                  </div>
                                  <div className="text-right">
                                     <p className="text-2xl font-black tracking-tighter">{voteCount}</p>
                                     <p className="text-[10px] font-black text-gray-600 uppercase">Votos</p>
                                  </div>
                               </div>

                               {gameState.config?.showVotes && !gameState.config?.secretVoting && voters.length > 0 && (
                                 <div className="flex flex-wrap gap-1 mt-2">
                                    {voters.map((v, i) => (
                                      <span key={i} className="px-2 py-0.5 bg-black/40 text-[8px] font-black uppercase text-gray-400 rounded-full">
                                        Votado por: {v}
                                      </span>
                                    ))}
                                 </div>
                               )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
               </div>

               <button 
                onClick={handleRevealElimination}
                className="w-full py-6 bg-white text-black font-black rounded-3xl shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all"
               >
                 <Eye size={24} /> REVELAR IDENTIDADE
               </button>
            </motion.div>
          )}

          {/* GUESSING SCREEN */}
          {screen === 'guessing' && (
            <motion.div 
              key="guessing"
              className="space-y-12 py-20 text-center"
            >
               <div className="space-y-4">
                <Zap size={60} className="mx-auto text-orange-500 animate-bounce" />
                <h2 className="text-4xl font-black">CONTRA-ATAQUE!</h2>
                <p className="text-gray-500 font-bold px-8">O impostor foi descoberto, mas ainda tem uma chance. Qual era a palavra secreta?</p>
              </div>

              <div className="space-y-4">
                <input 
                  id="guessInput"
                  type="text" 
                  placeholder="DIGITE A PALAVRA..."
                  className="w-full bg-[#18181b] border-2 border-orange-500/50 p-6 rounded-3xl outline-none text-center text-2xl font-black focus:border-orange-500 transition-all"
                />
                <button 
                  onClick={() => {
                    const input = (document.getElementById('guessInput') as HTMLInputElement).value;
                    handleGuess(input);
                  }}
                  className="w-full py-6 bg-orange-500 text-black font-black rounded-3xl shadow-2xl"
                >
                  TENTAR SORTE
                </button>
              </div>
            </motion.div>
          )}

          {/* RESULT SCREEN */}
          {screen === 'result' && (
            <motion.div 
              key="result"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="space-y-6 text-center pb-12"
            >
              <div className="space-y-4">
                <motion.div 
                  initial={{ rotate: -20, scale: 0 }}
                  animate={{ rotate: 0, scale: 1 }}
                  whileInView={{ scale: [1, 1.2, 1], shadow: ["0 0 20px rgba(255,255,255,0.1)", "0 0 50px rgba(255,255,255,0.3)", "0 0 20px rgba(255,255,255,0.1)"] }}
                  transition={{ repeat: Infinity, duration: 4 }}
                  className={`w-32 h-32 rounded-full mx-auto flex items-center justify-center border-4 border-white/10 ${
                    players.some(p => gameState.impostors?.includes(p.id) && p.history[p.history.length-1] === 'W') 
                      ? 'bg-red-500 text-white' 
                      : 'bg-green-500 text-white'
                  }`}
                >
                  <Trophy size={60} />
                </motion.div>
                <div className="space-y-1">
                   <h2 className="text-5xl font-black italic tracking-tighter leading-none">PARALISAÇÃO</h2>
                   <p className="text-orange-500 font-black text-[10px] tracking-[5px] uppercase">
                     {players.some(p => gameState.impostors?.includes(p.id) && p.history[p.history.length-1] === 'W') 
                      ? 'O INFILTRADO ESCAPOU' 
                      : 'A ALCATÉIA VENCEU'}
                   </p>
                </div>

                <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-6">
                   <div className="flex justify-center -space-x-4">
                      {gameState.impostors?.map(id => {
                        const p = players.find(x => x.id === id);
                        return (
                          <motion.div 
                            key={id} 
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            className="w-16 h-16 rounded-2xl border-4 border-[#18181b] overflow-hidden bg-gray-800 shadow-2xl z-10 relative"
                          >
                             <img src={getAvatarUrl(p!)} alt={p?.name} className="w-full h-full object-cover" />
                             <div className="absolute top-0 right-0 p-1 bg-red-500">
                                <Skull size={10} className="text-white" />
                             </div>
                          </motion.div>
                        );
                      })}
                   </div>
                   <div>
                     <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-1">IDENTIDADE DA FRAUDE:</p>
                     <p className="text-xl font-black italic">{gameState.impostors?.map(id => players.find(x => x.id === id)?.name).join(' & ')}</p>
                     <div className="mt-4 grid grid-cols-2 gap-2">
                        <div className="bg-black/40 p-3 rounded-2xl border border-white/5">
                           <p className="text-[8px] font-black text-gray-500 uppercase">Palavra</p>
                           <p className="text-xs font-black text-white">{gameState.currentWord?.word.toUpperCase()}</p>
                        </div>
                        <div className="bg-black/40 p-3 rounded-2xl border border-white/5">
                           <p className="text-[8px] font-black text-gray-500 uppercase">Categoria</p>
                           <p className="text-xs font-black text-white">{gameState.currentWord?.category}</p>
                        </div>
                     </div>
                   </div>
                </div>
              </div>

              {/* Game Stats Comparison Summary */}
              <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/10 space-y-4">
                 <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest text-left">Resumo de Ganhos</h3>
                 <div className="space-y-2">
                    {players.map(p => {
                      const isImp = gameState.impostors?.includes(p.id);
                      const wins = players.some(x => gameState.impostors?.includes(x.id) && x.history[x.history.length-1] === 'W');
                      const won = (isImp && wins) || (!isImp && !wins);
                      return (
                        <div key={p.id} className="flex items-center justify-between bg-black/20 p-3 rounded-2xl border border-white/5">
                           <div className="flex items-center gap-3">
                              <img src={getAvatarUrl(p)} className="w-8 h-8 rounded-lg" />
                              <p className="text-xs font-black">{p.name}</p>
                           </div>
                           <p className={`text-xs font-black ${won ? 'text-green-500' : 'text-red-500'}`}>
                              {won ? '+300 XP' : '-150 XP'}
                           </p>
                        </div>
                      )
                    })}
                 </div>
              </div>

              <div className="grid gap-3">
                <button 
                  onClick={startGame}
                  className="w-full py-6 bg-white text-black font-black rounded-3xl shadow-2xl active:scale-95 transition-all uppercase text-xs tracking-widest"
                >
                  Jogar Novamente
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={shareResult}
                    className="w-full py-5 bg-[#25D366]/10 border border-[#25D366]/20 text-[#25D366] font-black rounded-3xl flex items-center justify-center gap-2 transition-transform active:scale-95 text-[10px]"
                  >
                    <Share2 size={16} /> WHATSAPP
                  </button>
                  <button 
                    onClick={() => setScreen('home')}
                    className="w-full py-5 bg-[#18181b] border border-white/5 text-gray-500 font-bold rounded-3xl active:scale-95 transition-all text-[10px] uppercase tracking-widest"
                  >
                    Menu Principal
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* CREDITS SCREEN */}
          {screen === 'credits' && (
            <motion.div key="credits" className="space-y-8 py-12">
               <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black uppercase tracking-tighter">Sobre o Projeto</h2>
                <div className="w-10 h-10" />
              </div>

               <div className="bg-[#18181b] p-8 rounded-[40px] border border-white/5 space-y-8 text-center">
                  <div className="space-y-4">
                    <div className="w-24 h-24 bg-gradient-to-br from-orange-500 to-red-500 rounded-3xl mx-auto flex items-center justify-center shadow-xl rotate-6">
                       <Zap size={48} className="text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black">FOX IMPOSTOR</h3>
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Versão Experience 2.0</p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-4 border-t border-white/5">
                    <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Desenvolvido por</p>
                    <p className="text-xl font-black text-orange-500 underline decoration-2 underline-offset-4">jaoxx99</p>
                  </div>

                  <div className="grid gap-3">
                    <a 
                      href="https://www.instagram.com/jaoxx99" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full py-5 bg-white text-black font-black rounded-3xl flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl"
                    >
                      <Camera size={20} /> SEGUIR NO INSTAGRAM
                    </a>
                  </div>

                  <p className="text-[10px] text-gray-500 font-medium leading-relaxed italic">
                    "Obrigado por jogar! Este app foi criado para elevar a experiência de jogos sociais mobile. Divirta-se com moderação e não deixe o impostor escapar."
                  </p>
               </div>
            </motion.div>
          )}
          {screen === 'leaderboard' && (() => {
                const sortedPlayers = [...players].sort((a, b) => {
                  if (rankTab === 'geral') return (b.xp || 0) - (a.xp || 0);
                  if (rankTab === 'impostor') return (b.stats?.impostorWins || 0) - (a.stats?.impostorWins || 0);
                  return (b.stats?.civilWins || 0) - (a.stats?.civilWins || 0);
                });

                const currentPlayerRank = sortedPlayers.findIndex(p => p.id === players[0]?.id) + 1;

                const mvps = {
                  king: [...players].sort((a, b) => (b.xp || 0) - (a.xp || 0))[0],
                  imp: [...players].sort((a, b) => (b.stats?.impostorWins || 0) - (a.stats?.impostorWins || 0))[0],
                  sniper: [...players].sort((a, b) => (b.stats?.correctVotes || 0) - (a.stats?.correctVotes || 0))[0]
                };

                return (
                  <motion.div key="leaderboard" className="space-y-6">
                    <div className="flex items-center justify-between">
                      <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                      <div className="text-center">
                        <h2 className="text-2xl font-black italic tracking-tighter leading-none">RANKING ELITE</h2>
                        <p className="text-[8px] font-black text-orange-500 uppercase tracking-widest mt-1">Temporada Ativa</p>
                      </div>
                      <div className="w-10 h-10" />
                    </div>

                    {/* Current Player Rank Indicator */}
                    <div className="bg-orange-500 p-4 rounded-3xl flex items-center justify-between shadow-[0_10px_30px_-5px_rgba(249,115,22,0.3)]">
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-xl bg-black/20 flex items-center justify-center font-black text-xl italic text-black">
                           #{currentPlayerRank}
                         </div>
                         <div>
                           <p className="text-[10px] font-black text-black/60 uppercase">Sua Posição</p>
                           <p className="text-sm font-black text-black uppercase">{players[0]?.name}</p>
                         </div>
                      </div>
                      <div className="text-right">
                         <p className="text-xs font-black text-black">{players[0]?.xp} XP</p>
                         <p className="text-[8px] font-black text-black/60 uppercase">Total Acumulado</p>
                      </div>
                    </div>

                    <div className="bg-[#18181b] p-2 rounded-2xl flex gap-1 border border-white/5">
                      {['geral', 'impostor', 'civil'].map((t: any) => (
                        <button 
                          key={t}
                          onClick={() => setRankTab(t)}
                          className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                            rankTab === t ? 'bg-orange-500 text-black' : 'text-gray-500 hover:bg-white/5'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    {rankTab === 'geral' && (
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-[#18181b] p-4 rounded-3xl border border-yellow-500/20 text-center space-y-2 relative overflow-hidden group">
                          <div className="absolute top-0 left-0 right-0 h-1 bg-yellow-500" />
                          <Crown size={20} className="mx-auto text-yellow-500 animate-pulse" />
                          <div>
                            <p className="text-[8px] font-black text-gray-500 uppercase">Rei</p>
                            <p className="text-xs font-black truncate">{mvps.king?.name}</p>
                          </div>
                        </div>
                        <div className="bg-[#18181b] p-4 rounded-3xl border border-red-500/20 text-center space-y-2 relative overflow-hidden">
                          <div className="absolute top-0 left-0 right-0 h-1 bg-red-500" />
                          <Skull size={20} className="mx-auto text-red-500" />
                          <div>
                            <p className="text-[8px] font-black text-gray-500 uppercase">Assassino</p>
                            <p className="text-xs font-black truncate">{mvps.imp?.name}</p>
                          </div>
                        </div>
                        <div className="bg-[#18181b] p-4 rounded-3xl border border-blue-500/20 text-center space-y-2 relative overflow-hidden">
                          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500" />
                          <Target size={20} className="mx-auto text-blue-500" />
                          <div>
                            <p className="text-[8px] font-black text-gray-500 uppercase">Sniper</p>
                            <p className="text-xs font-black truncate">{mvps.sniper?.name}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-3">
                      {sortedPlayers.map((p, idx) => (
                         <div 
                          key={p.id} 
                          className={`relative bg-[#18181b] p-4 rounded-3xl border transition-all ${
                            idx === 0 ? 'border-yellow-500/30 bg-gradient-to-br from-[#18181b] to-yellow-500/5' : 'border-white/5'
                          }`}
                         >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <span className={`text-2xl font-black italic italic ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-gray-400' : idx === 2 ? 'text-orange-900' : 'opacity-10'}`}>
                                  #{idx+1}
                                </span>
                                <div 
                                  onClick={() => {
                                    setCustomizingPlayerId(p.id);
                                    setScreen('profile');
                                  }}
                                  className="w-12 h-12 bg-gray-900 rounded-xl overflow-hidden flex items-center justify-center border-2 cursor-pointer shadow-lg active:scale-90 transition-transform"
                                  style={{ borderColor: p.customization?.frameColor || 'transparent' }}
                                >
                                  <img src={getAvatarUrl(p)} className="w-full h-full object-cover" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-black text-sm" style={{ color: p.customization?.nameColor || '#ffffff' }}>{p.name}</p>
                                    <LeagueBadge league={p.league} />
                                  </div>
                                  <div className="flex items-center gap-2">
                                     <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none">{p.currentTitle}</p>
                                     {p.streak > 2 && (
                                       <span className="text-[8px] font-black text-orange-500 bg-orange-500/10 px-1.5 py-0.5 rounded-full">🔥 {p.streak}</span>
                                     )}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-xl font-black text-orange-500 uppercase leading-none">
                                  {rankTab === 'geral' ? p.xp : rankTab === 'impostor' ? p.stats.impostorWins : p.stats.civilWins}
                                </p>
                                <p className="text-[8px] font-black text-gray-600 tracking-widest uppercase mt-1">
                                  {rankTab === 'geral' ? 'XP' : 'VITÓRIAS'}
                                </p>
                              </div>
                            </div>
                         </div>
                      ))}
                    </div>
                  </motion.div>
                );
              })()}

          {/* AVATAR EDITOR SCREEN */}
          {screen === 'avatar-editor' && customizingPlayerId && (
            <motion.div key="avatar-editor" className="space-y-8 pb-24">
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('setup')} className="p-3 bg-[#18181b] rounded-full text-gray-400">
                  <ChevronLeft size={24} />
                </button>
                <h2 className="text-2xl font-black">ESTILO DA RAPOSA</h2>
                <div className="w-10 h-10" />
              </div>

              <div className="flex flex-col items-center gap-6">
                <div className="w-56 h-56 bg-gradient-to-br from-orange-400/20 to-orange-600/10 rounded-[40px] p-8 border border-white/10 relative">
                  <img src={getAvatarUrl(players.find(p => p.id === customizingPlayerId)!)} className="w-full h-full object-contain" />
                  <div className="absolute -bottom-4 right-4 bg-orange-500 text-black px-4 py-2 rounded-2xl font-black text-xs shadow-xl">PREVIEW 2.0</div>
                </div>
                <h3 className="text-xl font-black">{players.find(p => p.id === customizingPlayerId)?.name}</h3>
              </div>

              <div className="space-y-8">
                {Object.entries(AVATAR_OPTIONS).map(([key, options]) => (
                  <div key={key} className="space-y-3">
                    <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[3px] ml-1">{key}</h4>
                    <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                      {options.map(opt => (
                        <button 
                          key={opt}
                          onClick={() => updateAvatarConfig(customizingPlayerId, key, opt)}
                          className={`flex-shrink-0 px-4 py-3 rounded-2xl border text-xs font-bold transition-all ${
                            (players.find(p => p.id === customizingPlayerId)?.avatarConfig as any)?.[key] === opt
                              ? 'bg-orange-500 text-black border-orange-500'
                              : 'bg-[#18181b] border-white/5 text-gray-400 hover:border-white/20'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => setScreen('setup')}
                className="w-full py-5 bg-white text-black font-black rounded-3xl transition-all shadow-xl fixed bottom-8 left-6 right-6 max-w-sm mx-auto z-50"
              >
                SALVAR ESTILO
              </button>
            </motion.div>
          )}

          {/* UPDATE LOGS */}
          {screen === 'update-logs' && (
            <motion.div key="logs" className="space-y-8">
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black italic tracking-tighter">HISTÓRICO FOX</h2>
                <div className="w-10 h-10" />
              </div>
              <div className="space-y-6">
                {UPDATE_LOGS.map(log => (
                  <div key={log.version} className="bg-[#18181b] p-6 rounded-3xl border border-white/5 relative">
                    <div className={`absolute top-6 right-6 px-2 py-1 rounded text-[8px] font-black uppercase ${log.version === '2.0' ? 'bg-orange-500 text-black' : 'bg-gray-800'}`}>v{log.version}</div>
                    <h3 className="text-lg font-black">{log.version === '2.0' ? 'The Big Evolution' : log.version === '1.6' ? 'Ranked Update' : 'Genesis'}</h3>
                    <p className="text-[10px] text-gray-600 font-bold mb-4">{log.date}</p>
                    <ul className="space-y-2">
                       {log.changes.map((change, i) => (
                         <li key={i} className="text-xs text-gray-400 flex items-center gap-2">
                            <div className="w-1 h-1 bg-orange-500 rounded-full" /> {change}
                         </li>
                       ))}
                    </ul>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
          {/* PROFILE SCREEN */}
          {screen === 'profile' && customizingPlayerId && (
            <motion.div key="profile" className="space-y-6 pb-20 px-2 md:px-0">
               <div className="flex items-center justify-between">
                <button onClick={() => { setScreen('leaderboard'); setComparingWithPlayerId(null); }} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <div className="text-center">
                  <h2 className="text-2xl font-black italic tracking-tighter leading-none text-white">CENTRAL DO AGENTE</h2>
                  <p className="text-[8px] font-black text-orange-500 uppercase tracking-widest mt-1">Dossiê Confidencial</p>
                </div>
                <div className="w-10 h-10" />
              </div>

              {(() => {
                const p = players.find(x => x.id === customizingPlayerId);
                if (!p) return null;
                return (
                  <div className="space-y-6">
                    {/* Header Card */}
                    <div className="bg-[#18181b] p-8 rounded-[40px] border border-white/5 relative overflow-hidden text-center">
                       <div className="relative inline-block mb-4">
                          <div 
                            className="w-32 h-32 rounded-[32px] overflow-hidden border-4 shadow-2xl relative z-10 bg-gray-900"
                            style={{ borderColor: p.customization?.frameColor || 'transparent' }}
                          >
                            <img src={getAvatarUrl(p)} className="w-full h-full object-cover" />
                          </div>
                          <div className="absolute -bottom-2 -right-2 bg-orange-500 text-black px-3 py-1 rounded-xl font-black text-xs z-20 shadow-lg">
                            LV. {p.level}
                          </div>
                       </div>
                       
                       <div className="space-y-1">
                          <h3 className="text-2xl font-black italic tracking-tighter" style={{ color: p.customization?.nameColor || '#fff' }}>{p.name}</h3>
                          <div className="flex items-center justify-center gap-2">
                             <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">{p.currentTitle}</p>
                             <LeagueBadge league={p.league} />
                          </div>
                       </div>

                       <div className="mt-6 space-y-2">
                          <div className="flex justify-between text-[8px] font-black text-gray-600 uppercase tracking-widest mb-1 px-1">
                             <span>XP PROGRESSO</span>
                             <span>{p.xp % 500} / 500</span>
                          </div>
                          <div className="w-full h-2 bg-black/40 rounded-full border border-white/5 overflow-hidden">
                             <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${((p.xp % 500) / 500) * 100}%` }}
                              className="h-full bg-orange-500 shadow-[0_0_10px_#f97316]"
                             />
                          </div>
                       </div>
                    </div>

                    <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-6">
                      <h4 className="text-xs font-black text-white/40 uppercase tracking-widest flex items-center gap-2"><Sparkles size={14} /> Personalização</h4>
                      
                      <div className="space-y-3">
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Cor do Nome</p>
                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                          {['#ffffff', '#f97316', '#3b82f6', '#22c55e', '#a855f7', '#fb7185', '#fbbf24'].map(color => (
                            <button 
                              key={color}
                              onClick={() => setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, customization: { ...x.customization!, nameColor: color } } : x))}
                              className={`w-10 h-10 rounded-xl border-2 transition-all flex-shrink-0 ${p.customization?.nameColor === color ? 'border-white scale-110' : 'border-transparent'}`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Moldura Épica</p>
                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                           <button 
                            onClick={() => setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, customization: { ...x.customization!, frameColor: 'transparent' } } : x))}
                            className={`w-12 h-12 rounded-xl bg-black border-2 flex items-center justify-center flex-shrink-0 ${p.customization?.frameColor === 'transparent' ? 'border-orange-500' : 'border-white/5'}`}
                           >
                             <EyeOff size={16} className="text-gray-600" />
                           </button>
                           {['#f97316', '#3b82f6', '#22c55e', '#fbbf24', '#ffffff'].map(color => (
                            <button 
                              key={color}
                              onClick={() => setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, customization: { ...x.customization!, frameColor: color } } : x))}
                              className={`w-12 h-12 rounded-xl border-4 transition-all flex-shrink-0 ${p.customization?.frameColor === color ? 'border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.2)]' : 'border-white/5'}`}
                              style={{ borderColor: color }}
                            >
                               <div className="w-full h-full bg-gray-900 rounded-sm" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-4">
                       <div className="bg-[#18181b] p-4 rounded-3xl border border-white/5 text-center">
                          <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Partidas</p>
                          <p className="text-xl font-black">{p.stats?.gamesPlayed || 0}</p>
                       </div>
                       <div className="bg-[#18181b] p-4 rounded-3xl border border-white/5 text-center text-orange-500">
                          <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Taxa Vitória</p>
                          <p className="text-xl font-black">
                             {p.stats?.gamesPlayed ? Math.round(((p.stats.impostorWins + p.stats.civilWins) / p.stats.gamesPlayed) * 100) : 0}%
                          </p>
                       </div>
                       <div className="bg-[#18181b] p-4 rounded-3xl border border-white/5 text-center flex flex-col items-center justify-center">
                          <Skull size={14} className="text-red-500 mb-1" />
                          <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Vitórias Impostor</p>
                          <p className="text-xl font-black">{p.stats?.impostorWins || 0}</p>
                       </div>
                       <div className="bg-[#18181b] p-4 rounded-3xl border border-white/5 text-center flex flex-col items-center justify-center">
                          <Shield size={14} className="text-blue-500 mb-1" />
                          <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Vitórias Civil</p>
                          <p className="text-xl font-black">{p.stats?.civilWins || 0}</p>
                       </div>
                    </div>

                    <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-white/40 uppercase tracking-widest flex items-center gap-2">🕹️ Detalhes Extra</h4>
                      </div>
                      <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-1">
                           <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1"><Target size={10} className="text-orange-500" /> Votos Precisos</p>
                           <p className="text-xl font-black">{p.stats.correctVotes}</p>
                         </div>
                         <div className="space-y-1">
                           <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1"><Hash size={10} className="text-emerald-500" /> Adivinhações</p>
                           <p className="text-xl font-black">{p.stats.wordGuesses}</p>
                         </div>
                      </div>
                      <div className="pt-4 border-t border-white/5">
                        <p className="text-[8px] font-black text-gray-500 uppercase mb-2">Histórico Recente</p>
                        <div className="flex gap-1.5 flex-wrap">
                          {p.history.slice(-10).map((res, i) => (
                             <div 
                              key={i} 
                              className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black transition-all hover:scale-110 ${
                                res === 'W' ? 'bg-orange-500 text-black shadow-[0_0_10px_#f97316]' : 'bg-red-500/20 text-red-500 border border-red-500/20'
                              }`}
                             >
                               {res}
                             </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Comparison Widget */}
                    <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-white/40 uppercase tracking-widest flex items-center gap-2">📊 Comparar Agentes</h4>
                        <button 
                          onClick={() => setComparingWithPlayerId(comparingWithPlayerId ? null : (players.find(x => x.id !== p.id)?.id || null))}
                          className="px-3 py-1 bg-orange-500 text-black rounded-lg text-[8px] font-black uppercase transition-all shadow-[0_5px_15px_-5px_rgba(249,115,22,0.4)]"
                        >
                          {comparingWithPlayerId ? 'Fechar' : '⚖️ Comparar'}
                        </button>
                      </div>

                      {comparingWithPlayerId && (
                        <div className="bg-black/20 rounded-2xl p-4 space-y-4 shadow-inner">
                           {(() => {
                              const p2 = players.find(x => x.id === comparingWithPlayerId);
                              if (!p2) return null;
                              return (
                                <div className="space-y-4">
                                   <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                         <img src={getAvatarUrl(p)} className="w-10 h-10 rounded-lg shadow-lg" />
                                         <span className="text-[10px] font-black text-white uppercase">{p.name}</span>
                                      </div>
                                      <span className="text-xs font-black text-orange-500 italic">VS</span>
                                      <div className="flex items-center gap-2 text-right">
                                         <span className="text-[10px] font-black text-white uppercase">{p2.name}</span>
                                         <img src={getAvatarUrl(p2)} className="w-10 h-10 rounded-lg shadow-lg" />
                                      </div>
                                   </div>
                                   <div className="space-y-2">
                                      {[
                                         { label: 'XP TOTAL', v1: p.xp, v2: p2.xp },
                                         { label: 'VITÓRIAS', v1: p.wins, v2: p2.wins },
                                         { label: 'ACERTOS', v1: p.stats.correctVotes, v2: p2.stats.correctVotes }
                                      ].map(row => (
                                        <div key={row.label} className="space-y-1">
                                           <div className="flex justify-between text-[7px] font-black text-gray-500 uppercase tracking-widest px-1">
                                              <span>{row.v1}</span>
                                              <span>{row.label}</span>
                                              <span>{row.v2}</span>
                                           </div>
                                           <div className="h-1 bg-white/5 rounded-full overflow-hidden flex">
                                              <div style={{ width: `${(row.v1 / (row.v1 + row.v2 || 1)) * 100}%` }} className="bg-orange-500 h-full shadow-[0_0_8px_rgba(249,115,22,0.3)]" />
                                              <div style={{ width: `${(row.v2 / (row.v1 + row.v2 || 1)) * 100}%` }} className="bg-white/20 h-full" />
                                           </div>
                                        </div>
                                      ))}
                                   </div>
                                </div>
                              )
                           })()}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 text-center">
                          <p className="text-[10px] font-black text-gray-600 uppercase mb-2">Vitórias Totais</p>
                          <p className="text-4xl font-black italic">{p.wins}</p>
                       </div>
                       <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 text-center">
                          <p className="text-[10px] font-black text-gray-600 uppercase mb-2">Experiência</p>
                          <p className="text-4xl font-black italic">{p.xp}</p>
                       </div>
                    </div>

                    <div className="space-y-4">
                       <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[3px] ml-1">Títulos Desbloqueados</h4>
                       <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                          {p.titles.map(title => (
                            <button 
                              key={title}
                              onClick={() => setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, currentTitle: title } : x))}
                              className={`flex-shrink-0 px-6 py-3 rounded-2xl border text-[10px] font-black uppercase tracking-widest transition-all ${
                                p.currentTitle === title ? 'bg-orange-500 text-black border-orange-500' : 'bg-[#18181b] border-white/5 text-gray-500'
                              }`}
                            >
                               {title}
                            </button>
                          ))}
                       </div>
                    </div>

                    <div className="grid gap-4">
                      <button 
                        onClick={() => setScreen('achievements')}
                        className="w-full py-5 bg-[#18181b] border border-orange-500/30 text-orange-500 font-black rounded-3xl flex items-center justify-center gap-3"
                      >
                        <Medal size={20} /> VER CONQUISTAS
                      </button>
                      
                      <button 
                        onClick={() => setScreen('leaderboard')}
                        className="w-full py-6 bg-white text-black font-black rounded-3xl shadow-xl transition-all active:scale-95"
                      >
                        CONFIRMAR MUDANÇAS
                      </button>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          )}

          {/* ACHIEVEMENTS SCREEN */}
          {screen === 'achievements' && customizingPlayerId && (
            <motion.div key="achievements" className="space-y-8">
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('profile')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black italic">CONQUISTAS</h2>
                <div className="w-10 h-10" />
              </div>
              <div className="space-y-4">
                {players.find(p => p.id === customizingPlayerId)?.achievements.map(a => (
                  <div key={a.id} className={`p-6 rounded-3xl border transition-all flex items-center gap-6 ${a.unlocked ? 'bg-orange-500/10 border-orange-500' : 'bg-[#18181b] border-white/5 opacity-40'}`}>
                    <div className="text-4xl">{a.unlocked ? a.icon : '🔒'}</div>
                    <div>
                      <h4 className="font-black text-sm uppercase">{a.name}</h4>
                      <p className="text-[10px] font-bold text-gray-500">{a.description}</p>
                    </div>
                    {a.unlocked && <div className="ml-auto text-orange-500"><ShieldCheck size={20} /></div>}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ADMIN LOGIN SCREEN */}
          {screen === 'admin-login' && (
            <motion.div key="admin-auth" className="space-y-8 py-12">
               <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black">ACESSO RESTRITO</h2>
                <div className="w-10 h-10" />
              </div>
              <div className="bg-[#18181b] p-8 rounded-[40px] border border-white/5 space-y-6">
                 <Shield size={48} className="mx-auto text-orange-500" />
                 <div className="space-y-4">
                    <div className="space-y-2">
                       <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Usuário</p>
                       <input id="adminUser" type="text" className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl outline-none focus:border-orange-500 font-bold" />
                    </div>
                    <div className="space-y-2">
                       <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Senha Mestra</p>
                       <input id="adminPass" type="password" className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl outline-none focus:border-orange-500 font-bold" />
                    </div>
                 </div>
                 <button 
                  onClick={() => {
                    const user = (document.getElementById('adminUser') as HTMLInputElement).value;
                    const pass = (document.getElementById('adminPass') as HTMLInputElement).value;
                    if(user === 'joaopedro' && pass === '12345678910haha') {
                      setIsAdminAuthenticated(true);
                      setScreen('admin-dashboard');
                    } else {
                      alert("ACESSO NEGADO: Credenciais inválidas.");
                    }
                  }}
                  className="w-full py-5 bg-white text-black font-black rounded-3xl"
                 >
                   ENTRAR NO SISTEMA
                 </button>
              </div>
            </motion.div>
          )}

          {/* ADMIN DASHBOARD SCREEN */}
          {screen === 'admin-dashboard' && isAdminAuthenticated && (
            <motion.div key="admin" className="space-y-8 pb-32">
               <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black flex items-center gap-2">SISTEMA <Activity size={20} className="text-orange-500" /></h2>
                <div className="w-10 h-10" />
              </div>

              {/* Data Recovery Section */}
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={exportData}
                  className="py-5 bg-blue-600/10 border border-blue-500/20 rounded-3xl flex flex-col items-center gap-2 transition-all hover:bg-blue-600/20"
                >
                  <Search size={24} className="text-blue-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Exportar Dados</span>
                </button>
                <div className="relative">
                  <input type="file" accept=".json" onChange={importData} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                  <button className="w-full h-full py-5 bg-green-600/10 border border-green-500/20 rounded-3xl flex flex-col items-center gap-2 transition-all hover:bg-green-600/20">
                    <History size={24} className="text-green-500" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Importar Dados</span>
                  </button>
                </div>
              </div>

              {/* Shortcuts and Stats Section */}
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setScreen('update-logs')}
                  className="py-5 bg-[#18181b] border border-white/5 rounded-3xl flex flex-col items-center gap-2 text-[10px] font-black uppercase hover:border-orange-500/30 transition-all pointer-events-auto"
                >
                  <List size={18} className="text-orange-500" />
                  Logs Sistema
                </button>
                <button 
                  onClick={() => setScreen('ai-lab')}
                  className="py-5 bg-[#18181b] border border-white/5 rounded-3xl flex flex-col items-center gap-2 text-[10px] font-black uppercase hover:border-blue-500/30 transition-all pointer-events-auto"
                >
                  <Sparkles size={18} className="text-blue-500" />
                  IA Lab Pro
                </button>
              </div>

              <div className="space-y-4">
                 <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><Trophy size={14} /> Estatísticas do Sistema</h3>
                 <div className="grid grid-cols-3 gap-3">
                    <div className="bg-[#18181b] p-4 rounded-2xl border border-white/5 text-center">
                       <p className="text-[8px] font-bold text-gray-600 uppercase mb-1">Temas</p>
                       <p className="text-lg font-black">{Object.keys(customWordPool).length}</p>
                    </div>
                    <div className="bg-[#18181b] p-4 rounded-2xl border border-white/5 text-center">
                       <p className="text-[8px] font-bold text-gray-600 uppercase mb-1">Palavras</p>
                       <p className="text-lg font-black">
                         {Object.values(customWordPool).reduce((a: number, b: any) => a + (b?.length || 0), 0)}
                       </p>
                    </div>
                    <div className="bg-[#18181b] p-4 rounded-2xl border border-white/5 text-center">
                       <p className="text-[8px] font-bold text-gray-600 uppercase mb-1">Jogadores</p>
                       <p className="text-lg font-black">{players.length}</p>
                    </div>
                 </div>
              </div>
              <div className="space-y-4">
                 <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><EyeOff size={14} /> Blacklist de Palavras</h3>
                 <div className="bg-[#18181b] p-6 rounded-3xl border border-white/5 space-y-4">
                    <div className="flex gap-2">
                       <input id="blackWordInput" type="text" placeholder="Palavra proibida..." className="flex-1 bg-black/40 border border-white/10 p-4 rounded-xl outline-none text-sm font-bold" />
                       <button 
                        onClick={() => {
                          const w = (document.getElementById('blackWordInput') as HTMLInputElement).value;
                          if(w) {
                            setGameState(prev => ({ ...prev, blacklist: [...(prev.blacklist || []), w] }));
                            (document.getElementById('blackWordInput') as HTMLInputElement).value = '';
                          }
                        }}
                        className="p-4 bg-red-500 text-white rounded-xl"
                       >
                         <Plus size={20} />
                       </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                       {gameState.blacklist?.map(w => (
                         <span key={w} className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black rounded-full flex items-center gap-2">
                            {w}
                            <button onClick={() => setGameState(prev => ({ ...prev, blacklist: prev.blacklist?.filter(x => x !== w) }))} className="hover:text-white">
                               <X size={12} />
                            </button>
                         </span>
                       ))}
                       {(!gameState.blacklist || gameState.blacklist.length === 0) && <p className="text-[10px] font-bold text-gray-700 italic">Nenhuma palavra banida</p>}
                    </div>
                 </div>
              </div>

              {/* Event Control Section */}
              <div className="space-y-4">
                 <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><Zap size={14} /> Controle de Eventos</h3>
                 <div className="bg-[#18181b] p-6 rounded-3xl border border-white/5 space-y-4">
                    <div className="flex items-center justify-between">
                       <p className="text-xs font-bold text-gray-400">Eventos Aleatórios</p>
                       <button 
                        onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, eventsEnabled: !prev.config?.eventsEnabled } }))}
                        className={`w-10 h-5 rounded-full relative transition-all ${gameState.config?.eventsEnabled ? 'bg-orange-500' : 'bg-gray-800'}`}
                       ><div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${gameState.config?.eventsEnabled ? 'right-0.5' : 'left-0.5'}`} /></button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                       {(['silêncio', 'confusão'] as RandomEvent[]).map(ev => (
                         <button 
                          key={ev}
                          onClick={() => {
                            setGameState(prev => ({ ...prev, randomEvent: ev }));
                            alert(`Evento forçado: ${ev}`);
                          }}
                          className="py-3 bg-white/5 border border-white/5 rounded-xl text-[10px] font-black uppercase text-gray-400 hover:border-orange-500/50 hover:text-orange-500"
                         >
                           {ev}
                         </button>
                       ))}
                    </div>
                 </div>
              </div>

              {/* Library Viewer Section */}
              <div className="space-y-4">
                 <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><List size={14} /> Visualizador de Biblioteca</h3>
                 <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                    {Object.keys(customWordPool).sort().map(cat => (
                      <button 
                        key={cat}
                        onClick={() => setCustomizingPlayerId(cat)} // Reusing customizingPlayerId as temp cat storage for dashboard
                        className={`flex-shrink-0 px-5 py-2 rounded-xl border text-[10px] font-black transition-all ${
                          customizingPlayerId === cat ? 'bg-white text-black border-white' : 'bg-[#18181b] border-white/5 text-gray-500'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                 </div>
                 
                 {customizingPlayerId && customWordPool[customizingPlayerId] && (
                    <div className="bg-[#18181b] rounded-3xl border border-white/5 divide-y divide-white/5 max-h-[300px] overflow-y-auto no-scrollbar">
                       {customWordPool[customizingPlayerId].map((w, i) => (
                         <div key={i} className="p-4 flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                               <p className="text-xs font-black uppercase text-white">{w.word}</p>
                               <span className={`text-[8px] px-2 py-0.5 rounded-full font-black ${
                                 w.difficulty === 'facil' ? 'bg-green-500/20 text-green-500' : 
                                 w.difficulty === 'medio' ? 'bg-yellow-500/20 text-yellow-500' : 
                                 'bg-red-500/20 text-red-500'
                               }`}>
                                 {w.difficulty?.toUpperCase() || 'NORMAL'}
                               </span>
                            </div>
                            <p className="text-[10px] font-bold text-gray-600 italic">Dica: {w.hint}</p>
                         </div>
                       ))}
                    </div>
                 )}
              </div>

              {/* Dangerous Zone */}
              <div className="space-y-4 pt-8">
                 <h3 className="text-xs font-black text-red-500 uppercase tracking-[4px] text-center">Protocolo de Limpeza</h3>
                 <div className="grid gap-3">
                    <button 
                      onClick={resetRanking}
                      className="w-full py-4 bg-red-500/10 border border-red-500/20 text-red-500 font-extrabold rounded-2xl text-xs uppercase"
                    >
                      Zerar Rankings e Níveis
                    </button>
                    <button 
                      onClick={resetWordPool}
                      className="w-full py-4 bg-red-500/10 border border-red-500/20 text-red-500 font-extrabold rounded-2xl text-xs uppercase"
                    >
                      Restaurar Temas de Fábrica
                    </button>
                    <button 
                      onClick={() => {
                        setIsAdminAuthenticated(false);
                        setScreen('home');
                      }}
                      className="w-full py-4 bg-gray-800 text-gray-500 font-extrabold rounded-2xl text-xs uppercase"
                    >
                      Sair do Admin
                    </button>
                 </div>
              </div>
            </motion.div>
          )}

          {/* MATCH CONFIG SCREEN */}
          {screen === 'match-config' && (
            <motion.div key="match-config" className="space-y-6 pb-20">
               <div className="flex items-center justify-between">
                <button onClick={() => setScreen(gameState.status === 'playing' || gameState.status === 'reveal' ? screen : 'setup')} className="p-3 bg-[#18181b] rounded-full text-gray-400">
                  <ChevronLeft size={24} />
                </button>
                <div className="text-center">
                  <h2 className="text-2xl font-black italic tracking-tighter leading-none">AJUSTES PREMIUM</h2>
                  <p className="text-[8px] font-black text-orange-500 uppercase tracking-widest mt-1">Sala de Controle</p>
                </div>
                <div className="w-10 h-10" />
              </div>

              <div className="space-y-4">
                {/* Time Card */}
                <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-5">
                  <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] flex items-center gap-2"><Clock size={14} className="text-orange-500" /> Gestão de Tempo</h3>
                  
                  <div className="flex items-center justify-between bg-black/20 p-4 rounded-2xl border border-white/5">
                    <div>
                      <p className="text-sm font-black text-white">Discussão</p>
                      <p className="text-[9px] text-gray-500 font-bold uppercase">Tempo total para blefar</p>
                    </div>
                    <select 
                      value={gameState.config?.discussionTime}
                      onChange={(e) => setGameState({...gameState, config: { ...gameState.config!, discussionTime: parseInt(e.target.value)}})}
                      className="bg-black/60 border border-white/10 rounded-xl px-4 py-2 text-xs font-black outline-none focus:border-orange-500"
                    >
                      <option value={30}>30s (Flash)</option>
                      <option value={60}>60s (Médio)</option>
                      <option value={120}>120s (Padrão)</option>
                      <option value={180}>180s (Longo)</option>
                      <option value={300}>300s (Hardcore)</option>
                    </select>
                  </div>
                </div>

                {/* Impostor Card */}
                <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-5">
                  <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] flex items-center gap-2"><Skull size={14} className="text-red-500" /> Config. do Impostor</h3>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-black text-white">Infiltrados</p>
                      <p className="text-[9px] text-gray-500 font-bold uppercase">Quantidade de Invasores</p>
                    </div>
                    <div className="flex gap-2">
                       {[1, 2, 3].map(n => (
                         <button 
                          key={n}
                          onClick={() => setGameState({ ...gameState, config: { ...gameState.config!, impostorCount: n } })}
                          className={`w-10 h-10 rounded-xl font-black transition-all ${
                            gameState.config?.impostorCount === n ? 'bg-orange-500 text-black shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'bg-black/40 text-gray-500'
                          }`}
                         >
                           {n}
                         </button>
                       ))}
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorSeesCategory: !prev.config?.impostorSeesCategory } }))}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${gameState.config?.impostorSeesCategory ? 'bg-orange-500/10 border-orange-500/30' : 'bg-black/20 border-white/5 opacity-50'}`}
                    >
                      <span className={`text-[10px] font-black uppercase tracking-widest ${gameState.config?.impostorSeesCategory ? 'text-orange-500' : 'text-gray-500'}`}>
                        {gameState.config?.impostorSeesCategory ? 'Impostor vê categoria' : 'Impostor não vê categoria'}
                      </span>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${gameState.config?.impostorSeesCategory ? 'bg-orange-500 text-black' : 'bg-gray-800 text-gray-600'}`}>
                        {gameState.config?.impostorSeesCategory ? <Eye size={18} /> : <EyeOff size={18} />}
                      </div>
                    </button>

                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorSeesHint: !prev.config?.impostorSeesHint } }))}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${gameState.config?.impostorSeesHint ? 'bg-blue-500/10 border-blue-500/30' : 'bg-black/20 border-white/5 opacity-50'}`}
                    >
                      <span className={`text-[10px] font-black uppercase tracking-widest ${gameState.config?.impostorSeesHint ? 'text-blue-500' : 'text-gray-500'}`}>
                        {gameState.config?.impostorSeesHint ? 'Impostor vê Dica' : 'Sem dica p/ Impostor'}
                      </span>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${gameState.config?.impostorSeesHint ? 'bg-blue-500 text-black' : 'bg-gray-800 text-gray-600'}`}>
                        <Sparkles size={18} />
                      </div>
                    </button>
                  </div>
                </div>

                {/* Voting Card */}
                <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-5">
                  <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] flex items-center gap-2"><Briefcase size={14} className="text-blue-500" /> Votação</h3>
                  
                  <div className="flex items-center justify-between bg-black/20 p-4 rounded-2xl border border-white/5">
                    <div>
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Segredo Absoluto</p>
                      <p className="text-[8px] text-gray-700 font-bold uppercase mt-1">Voto Secreto 🕵️</p>
                    </div>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, secretVoting: !prev.config?.secretVoting } }))}
                      className={`w-12 h-6 rounded-full relative transition-all ${gameState.config?.secretVoting ? 'bg-orange-500' : 'bg-gray-800'}`}
                    ><div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${gameState.config?.secretVoting ? 'right-1' : 'left-1'}`} /></button>
                  </div>
                </div>
              </div>

               <button 
                  onClick={() => setScreen(gameState.status === 'playing' || gameState.status === 'reveal' ? screen : 'setup')}
                  className="w-full py-6 bg-orange-500 text-black font-black rounded-3xl shadow-[0_10px_40px_rgba(249,115,22,0.3)] active:scale-95 transition-all text-sm tracking-widest uppercase mt-4"
                >
                  Confirmar Ajustes
                </button>
            </motion.div>
          )}

          {screen === 'ai-lab' && (
            <motion.div key="ai-lab" className="space-y-8">
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('admin-dashboard')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black flex items-center gap-2">GEMINI <Sparkles size={20} className="text-blue-500" /></h2>
                <div className="w-10 h-10" />
              </div>

              <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/5 p-8 rounded-[40px] border border-blue-500/20 text-center space-y-6">
                <Sparkles size={48} className="mx-auto text-blue-400" />
                <div className="space-y-2">
                  <h3 className="text-xl font-black">Poder Infinito</h3>
                  <p className="text-sm text-gray-400 font-medium text-balance">Deixe a inteligência artificial criar temas e palavras únicas para sua próxima partida.</p>
                </div>
                
                <div className="space-y-4">
                  <input 
                    id="aiThemeInput"
                    type="text" 
                    placeholder="Ex: Harry Potter, NBA, Animes..."
                    className="w-full bg-black/40 border border-white/10 p-5 rounded-3xl outline-none focus:border-blue-500 transition-all font-bold text-sm"
                  />
                  <button 
                    disabled={aiGenerating}
                    onClick={() => {
                      const theme = (document.getElementById('aiThemeInput') as HTMLInputElement).value;
                      if(theme) handleGenerateAI(theme);
                    }}
                    className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-3xl shadow-xl transition-all flex items-center justify-center gap-3"
                  >
                    {aiGenerating ? <Clock size={20} className="animate-spin" /> : <Zap size={20} fill="currentColor" />}
                    {aiGenerating ? 'GERANDO...' : 'CRIAR TEMA AGORA'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={exportData}
                  className="py-4 bg-[#18181b] border border-white/5 hover:border-blue-500 rounded-2xl flex flex-col items-center gap-2 transition-all group"
                >
                  <History size={20} className="text-blue-500 group-hover:rotate-12 transition-transform" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Exportar JSON</span>
                </button>
                <div className="relative">
                  <input 
                    type="file" 
                    accept=".json" 
                    onChange={importData} 
                    className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                  />
                  <button className="w-full py-4 bg-[#18181b] border border-white/5 hover:border-green-500 rounded-2xl flex flex-col items-center gap-2 transition-all group">
                    <Search size={20} className="text-green-500 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Importar JSON</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-black text-gray-600 uppercase tracking-widest pl-2">Biblioteca de Temas ({Object.keys(customWordPool).length})</h4>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                  {Object.keys(customWordPool).sort().map(cat => (
                     <div key={cat} className="flex items-center justify-between bg-[#18181b] p-4 rounded-2xl border border-white/5">
                        <span className="font-bold text-sm">{cat}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">
                            {customWordPool[cat].length} Palavras
                          </span>
                          <div className={`w-2 h-2 rounded-full ${INITIAL_CATEGORIES.includes(cat) ? 'bg-orange-500 shadow-[0_0_8px_#f97316]' : 'bg-blue-500 shadow-[0_0_8px_#3b82f6]'}`} />
                        </div>
                     </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}
