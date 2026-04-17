import React, { useState, useEffect, useRef, useCallback } from 'react';

const TRACKS = [
  {
    id: 1,
    title: 'Neon Drift (AI Generated)',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  },
  {
    id: 2,
    title: 'Cybernetic Pulse (AI Generated)',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  },
  {
    id: 3,
    title: 'Synthwave Skyline (AI Generated)',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  },
];

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const SPEED = 120; // ms per frame

function App() {
  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- Snake Game State ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const directionRef = useRef(direction);

  // Keep direction ref in sync for synchronous access in the loop
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => {
          // Autoplay policy might block it initially
          setIsPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const skipNext = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const skipPrev = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleAudioEnded = () => {
    skipNext();
  };

  // --- Snake Game Logic ---
  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      const collision = currentSnake.some(
        (segment) => segment.x === newFood.x && segment.y === newFood.y
      );
      if (!collision) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setGameStarted(true);
    // Auto-play music when starting a game if not playing
    if (!isPlaying) {
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (!gameStarted && e.key === " ") {
        resetGame();
        return;
      }
      if (gameOver && e.key === " ") {
        resetGame();
        return;
      }

      const { x, y } = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
          if (y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
          if (y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
          if (x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
          if (x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, gameOver]);

  // Game Loop
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y,
        };

        // Check wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Check self collision
        if (
          prevSnake.some(
            (segment) => segment.x === newHead.x && segment.y === newHead.y
          )
        ) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((s) => {
            const newScore = s + 10;
            if (newScore > highScore) setHighScore(newScore);
            return newScore;
          });
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, SPEED);
    return () => clearInterval(intervalId);
  }, [gameStarted, gameOver, food, generateFood, highScore]);

  // Render Game Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Glitch Grid
    ctx.lineWidth = 1;
    for (let i = 0; i <= CANVAS_SIZE; i += CELL_SIZE) {
      if (Math.random() > 0.98) {
        ctx.strokeStyle = 'rgba(255, 0, 255, 0.4)'; 
      } else {
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.15)';
      }
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(CANVAS_SIZE, i);
      ctx.stroke();
    }

    // Draw Food
    ctx.fillStyle = '#ff00ff'; 
    ctx.fillRect(food.x * CELL_SIZE, food.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(food.x * CELL_SIZE + CELL_SIZE / 2 - 2, food.y * CELL_SIZE, 4, CELL_SIZE);
    ctx.fillRect(food.x * CELL_SIZE, food.y * CELL_SIZE + CELL_SIZE / 2 - 2, CELL_SIZE, 4);

    // Draw Snake
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#ffffff' : '#00ffff'; 
      ctx.fillRect(segment.x * CELL_SIZE, segment.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      
      // Screen tear effect on snake sometimes
      if (Math.random() > 0.9) {
        ctx.fillStyle = '#ff00ff';
        ctx.fillRect(segment.x * CELL_SIZE + (Math.random()*6-3), segment.y * CELL_SIZE + 2, CELL_SIZE, 4);
      }
    });
    
  }, [snake, food]);

  return (
    <div className="min-h-screen bg-black text-[#00ffff] font-mono relative crt-flicker tracking-tighter uppercase overflow-hidden">
      <div className="scanlines"></div>
      <div className="static-noise"></div>
      
      {/* Glitch Overlay borders */}
      <div className="absolute inset-0 pointer-events-none border-[8px] border-[#ff00ff] opacity-80 mix-blend-screen z-40 glitch-border"></div>
      <div className="absolute inset-0 pointer-events-none border-[8px] border-[#00ffff] opacity-80 mix-blend-screen z-40 transform translate-x-1 translate-y-1"></div>

      <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col items-center gap-6 p-6 h-screen justify-center">
        
        {/* Header / Title */}
        <div className="text-center space-y-1 mt-4">
          <h1 className="text-5xl md:text-7xl font-bold glitch-text glitch-wrapper text-white" data-text="SYS.OVERRIDE // S.N.A.K.E">
            SYS.OVERRIDE // S.N.A.K.E
          </h1>
          <p className="text-[#ff00ff] text-sm tracking-widest font-bold bg-black inline-block px-2 border border-[#ff00ff]">
            WARNING: UNAUTHORIZED_ACCESS DETECTED
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="flex flex-col lg:flex-row gap-6 w-full justify-center lg:items-start shrink">
          
          {/* Left Column: Game Area */}
          <div className="flex flex-col gap-2 shrink-0">
            {/* Score Board */}
            <div className="flex justify-between items-center w-full max-w-[400px] border-2 border-[#00ffff] bg-black p-3 relative shadow-[4px_4px_0px_#ff00ff]">
              <div className="flex flex-col">
                <span className="text-xs text-[#ff00ff] tracking-widest mb-1">&gt; MEM_ALLOC</span>
                <span className="text-2xl font-bold tabular-nums leading-none">{score} BYTES</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs text-[#ff00ff] tracking-widest mb-1">&gt; PEAK_MEM</span>
                <span className="text-2xl font-bold tabular-nums leading-none">{highScore} BYTES</span>
              </div>
            </div>

            {/* Game Canvas Container */}
            <div className="relative group border-2 border-[#ff00ff] bg-black p-1 shadow-[4px_4px_0px_#00ffff]">
              <div className="relative bg-black overflow-hidden border border-[#00ffff]">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_SIZE}
                  height={CANVAS_SIZE}
                  className="block mx-auto image-rendering-pixelated"
                />

                {/* Overlays */}
                {!gameStarted && !gameOver && (
                  <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center border-[4px] border-dashed border-[#ff00ff] m-2">
                    <button 
                      onClick={resetGame}
                      className="px-6 py-2 text-xl font-bold text-black bg-[#00ffff] hover:bg-[#ff00ff] hover:text-white transition-none uppercase tracking-widest border-2 border-[#00ffff]"
                    >
                      [ EXECUTE ]
                    </button>
                    <p className="mt-4 text-[#ff00ff] text-xs">
                      USE [ARROWS] TO NAVIGATE
                      <br/>
                      [SPACE] TO INIT SECTOR
                    </p>
                  </div>
                )}

                {gameOver && (
                  <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-4 border-[4px] border-dashed border-[#ff00ff] m-2">
                    <h2 className="text-4xl font-bold text-[#ff00ff] mb-2 uppercase tracking-widest bg-[#00ffff] text-black px-2">FATAL ERROR</h2>
                    <p className="text-[#00ffff] mb-6 text-center text-sm">ORG_DEATH // SCORE_DUMP:<br/>{score} BYTES_LOST</p>
                    <button 
                      onClick={resetGame}
                      className="px-6 py-2 text-xl font-bold text-black bg-[#ff00ff] hover:bg-[#00ffff] transition-none uppercase tracking-widest border-2 border-[#ff00ff]"
                    >
                      [ REBOOT ]
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Music Player */}
          <div className="w-full max-w-[340px] flex flex-col gap-6">
            <div className="border-2 border-[#00ffff] bg-black p-4 relative shadow-[4px_4px_0px_#ff00ff]">
              
              <h3 className="text-xs uppercase tracking-widest text-[#ff00ff] mb-4 flex items-center justify-between border-b border-[#ff00ff] pb-1">
                <span>AUDIO_THREAD.ACTIVE</span>
                <span className="animate-pulse">_</span>
              </h3>

              {/* Tape / Visualizer Graphic */}
              <div className="w-full h-24 border border-[#00ffff] mb-4 relative flex items-end justify-center gap-[2px] p-1 bg-[#001111]">
                 {[...Array(30)].map((_, i) => (
                   <div 
                     key={i} 
                     className="w-full bg-[#00ffff]"
                     style={{ 
                       height: isPlaying ? `${Math.random() * 100}%` : '10%',
                       transition: 'height 0.1s linear',
                     }}
                   ></div>
                 ))}
                 
                 {/* Playback status text */}
                 <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none mix-blend-difference">
                   <div className="font-bold text-2xl tracking-tighter text-white opacity-80 bg-black px-2">
                     {isPlaying ? 'STREAMING' : 'IDLE'}
                   </div>
                 </div>
              </div>

              {/* Track Info */}
              <div className="mb-6">
                <div className="text-[#00ffff] font-bold text-lg truncate bg-[#ff00ff] text-black px-1 inline-block mb-1 max-w-full" title={TRACKS[currentTrackIndex].title}>
                  __{TRACKS[currentTrackIndex].title}
                </div>
                <div className="text-[#ff00ff] text-xs tracking-widest uppercase mt-1">
                  &gt; SECTOR_0{currentTrackIndex + 1}
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between border-t border-b border-[#00ffff] py-2">
                <button 
                  onClick={skipPrev}
                  className="px-2 py-1 text-[#00ffff] hover:bg-[#ff00ff] hover:text-black font-bold"
                >
                  [ &lt;&lt; ]
                </button>
                
                <button 
                  onClick={togglePlay}
                  className="px-4 py-1 bg-[#00ffff] text-black font-bold hover:bg-[#ff00ff] hover:text-white"
                >
                  {isPlaying ? '[ || ]' : '[ &gt;&gt; ]'}
                </button>
                
                <button 
                  onClick={skipNext}
                  className="px-2 py-1 text-[#00ffff] hover:bg-[#ff00ff] hover:text-black font-bold"
                >
                  [ &gt;&gt;| ]
                </button>

                <div className="w-px h-6 bg-[#ff00ff] mx-1"></div>

                <button 
                  onClick={toggleMute}
                  className="px-2 py-1 text-[#ff00ff] hover:bg-[#00ffff] hover:text-black font-bold"
                >
                  {isMuted ? '[MUT]' : '[VOL]'}
                </button>
              </div>

              {/* Hidden Audio Element */}
              <audio
                ref={audioRef}
                src={TRACKS[currentTrackIndex].url}
                onEnded={handleAudioEnded}
                preload="auto"
                loop={false}
              />
            </div>
            
            {/* Playlist Preview */}
            <div className="border border-[#ff00ff] bg-black p-3 shadow-[4px_4px_0px_#00ffff]">
              <h4 className="text-xs tracking-widest text-[#00ffff] mb-2 border-b border-[#00ffff] pb-1">BUFFER_POOL</h4>
              <div className="space-y-1">
                {TRACKS.map((track, idx) => (
                  <div 
                    key={track.id} 
                    className={`flex items-center gap-2 p-1 cursor-pointer font-bold text-xs ${idx === currentTrackIndex ? 'bg-[#ff00ff] text-black' : 'hover:bg-[#00ffff] text-[#00ffff] hover:text-black'}`}
                    onClick={() => {
                      setCurrentTrackIndex(idx);
                      setIsPlaying(true);
                    }}
                  >
                    <div className="opacity-80">[{idx + 1}]</div>
                    <div className="truncate w-full">{track.title}</div>
                    {idx === currentTrackIndex && isPlaying && (
                      <div className="flex gap-[1px] items-end h-3 w-4 shrink-0">
                        <div className="w-1 bg-black animate-pulse h-full"></div>
                        <div className="w-1 bg-black animate-pulse delay-75 h-2"></div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default App;
