import React, { useState, useEffect, useRef } from 'react';

const TRACKS = [
  {
    id: 1,
    title: "NEON_PULSE.WAV",
    artist: "SYNTH_MIND_01",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: 2,
    title: "CYBER_DREAMS.WAV",
    artist: "NEURAL_NET_99",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    id: 3,
    title: "DIGITAL_HORIZON.WAV",
    artist: "ALGORITHM_X",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  }
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'IDLE' | 'PLAYING' | 'CRASHED'>('IDLE');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const stateRef = useRef({
    snake: [{x: 10, y: 10}],
    dir: {x: 0, y: -1},
    nextDir: {x: 0, y: -1},
    food: {x: 15, y: 5},
    lastMoveTime: 0,
    moveInterval: 120,
    particles: [] as any[],
    shake: 0
  });

  // Audio effects
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("AUDIO_ERROR:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  // Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = (time: number) => {
      const state = stateRef.current;
      
      if (gameState === 'PLAYING') {
        if (time - state.lastMoveTime > state.moveInterval) {
          state.dir = state.nextDir;
          const head = state.snake[0];
          const newHead = { x: head.x + state.dir.x, y: head.y + state.dir.y };
          
          if (newHead.x < 0 || newHead.x >= 20 || newHead.y < 0 || newHead.y >= 20 || 
              state.snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
            setGameState('CRASHED');
            state.shake = 25;
          } else {
            state.snake.unshift(newHead);
            if (newHead.x === state.food.x && newHead.y === state.food.y) {
              setScore(s => {
                const ns = s + 10;
                setHighScore(hs => Math.max(hs, ns));
                return ns;
              });
              for(let i=0; i<15; i++) {
                state.particles.push({
                  x: state.food.x * 20 + 10,
                  y: state.food.y * 20 + 10,
                  vx: (Math.random() - 0.5) * 12,
                  vy: (Math.random() - 0.5) * 12,
                  life: 1.0
                });
              }
              state.food = { x: Math.floor(Math.random()*20), y: Math.floor(Math.random()*20) };
              state.moveInterval = Math.max(50, state.moveInterval - 2);
            } else {
              state.snake.pop();
            }
          }
          state.lastMoveTime = time;
        }
      }

      // Draw Background
      ctx.fillStyle = '#020202';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      if (state.shake > 0) {
        const dx = (Math.random() - 0.5) * state.shake;
        const dy = (Math.random() - 0.5) * state.shake;
        ctx.translate(dx, dy);
        state.shake *= 0.9;
        if (state.shake < 0.5) state.shake = 0;
      }

      // Draw Grid
      ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      for(let i=0; i<=400; i+=20) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 400); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(400, i); ctx.stroke();
      }

      // Draw Food (Magenta)
      ctx.fillStyle = '#ff00ff';
      ctx.shadowColor = '#ff00ff';
      ctx.shadowBlur = 15;
      ctx.fillRect(state.food.x * 20 + 2, state.food.y * 20 + 2, 16, 16);

      // Draw Snake (Cyan)
      ctx.fillStyle = '#00ffff';
      ctx.shadowColor = '#00ffff';
      ctx.shadowBlur = 10;
      state.snake.forEach((s, i) => {
        if (i === 0) {
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = '#00ffff';
        }
        ctx.fillRect(s.x * 20 + 1, s.y * 20 + 1, 18, 18);
      });

      // Draw Particles (Magenta)
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.04;
        if (p.life <= 0) {
          state.particles.splice(i, 1);
        } else {
          ctx.fillStyle = `rgba(255, 0, 255, ${p.life})`;
          ctx.shadowBlur = 0;
          ctx.fillRect(p.x, p.y, 4, 4);
        }
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState]);

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }
      
      const state = stateRef.current;
      
      if (e.key === ' ') {
        if (gameState !== 'PLAYING') {
          state.snake = [{x: 10, y: 10}];
          state.dir = {x: 0, y: -1};
          state.nextDir = {x: 0, y: -1};
          state.food = {x: Math.floor(Math.random()*20), y: Math.floor(Math.random()*20)};
          state.moveInterval = 120;
          state.particles = [];
          state.shake = 0;
          setScore(0);
          setGameState('PLAYING');
        }
      }

      if (gameState === 'PLAYING') {
        switch(e.key) {
          case 'ArrowUp': case 'w': case 'W': if (state.dir.y !== 1) state.nextDir = {x: 0, y: -1}; break;
          case 'ArrowDown': case 's': case 'S': if (state.dir.y !== -1) state.nextDir = {x: 0, y: 1}; break;
          case 'ArrowLeft': case 'a': case 'A': if (state.dir.x !== 1) state.nextDir = {x: -1, y: 0}; break;
          case 'ArrowRight': case 'd': case 'D': if (state.dir.x !== -1) state.nextDir = {x: 1, y: 0}; break;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  return (
    <div className="min-h-screen bg-[#020202] text-[#00ffff] font-mono p-4 flex flex-col items-center justify-center relative overflow-hidden selection:bg-[#ff00ff] selection:text-[#020202]">
      <div className="scanlines" />
      <div className="noise" />
      
      <div className="z-10 w-full max-w-5xl flex flex-col gap-8 tear">
        
        {/* Header */}
        <header className="border-b-4 border-[#ff00ff] pb-4 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <h1 className="text-5xl md:text-7xl font-bold glitch-text" data-text="PROTOCOL: SNAKE">PROTOCOL: SNAKE</h1>
            <p className="text-[#ff00ff] mt-2 text-xl md:text-2xl tracking-widest">SYS.VER 9.0.1 // GLITCH_ART_EDITION</p>
          </div>
          <div className="text-left md:text-right bg-[#00ffff]/10 p-4 border-2 border-[#00ffff]">
            <div className="text-2xl md:text-3xl">DATA: {score.toString().padStart(4, '0')}</div>
            <div className="text-xl md:text-2xl text-[#ff00ff]">PEAK: {highScore.toString().padStart(4, '0')}</div>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Game Canvas Container */}
          <div className="relative border-4 border-[#00ffff] bg-[#020202] shadow-[0_0_30px_rgba(0,255,255,0.2)] p-2 w-full lg:w-auto flex justify-center">
            <canvas 
              ref={canvasRef}
              width={400}
              height={400}
              className="block bg-[#020202] w-full max-w-[400px] aspect-square"
            />
            
            {gameState === 'IDLE' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#020202]/80 backdrop-blur-sm z-20">
                <div className="glitch-text text-4xl text-[#ff00ff] mb-6" data-text="SYSTEM STANDBY">SYSTEM STANDBY</div>
                <div className="animate-pulse text-2xl border-2 border-[#00ffff] px-6 py-3 bg-[#00ffff]/10">INPUT [SPACE] TO INITIALIZE</div>
              </div>
            )}

            {gameState === 'CRASHED' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#ff00ff]/10 backdrop-blur-md border-4 border-[#ff00ff] z-20">
                <div className="glitch-text text-5xl text-[#ff00ff] mb-4 bg-[#020202] px-4 py-2 border-2 border-[#ff00ff]" data-text="LINK SEVERED">LINK SEVERED</div>
                <div className="text-[#00ffff] text-2xl mb-8 bg-[#020202] px-4 py-2 border-2 border-[#00ffff]">FATAL ERROR AT DATA: {score}</div>
                <div className="animate-pulse text-2xl bg-[#020202] px-6 py-3 text-[#ff00ff] border-2 border-[#ff00ff] cursor-pointer hover:bg-[#ff00ff] hover:text-[#020202] transition-colors" onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', {key: ' '}))}>
                  INPUT [SPACE] TO REBOOT
                </div>
              </div>
            )}
          </div>

          {/* Audio Terminal */}
          <div className="flex-1 w-full border-4 border-[#ff00ff] p-6 flex flex-col shadow-[0_0_30px_rgba(255,0,255,0.2)] relative overflow-hidden bg-[#020202]/90">
            <div className="absolute top-0 left-0 w-full h-1 bg-[#00ffff] animate-pulse" />
            
            <h2 className="text-3xl mb-8 border-b-4 border-[#00ffff] inline-block pb-2">AUDIO_STREAM.EXE</h2>
            
            <div className="flex-1 flex flex-col justify-center">
              <div className="text-2xl text-[#ff00ff] mb-2">&gt; CURRENT_TRACK:</div>
              <div className="text-4xl font-bold glitch-text mb-4 truncate" data-text={TRACKS[currentTrackIndex].title}>
                {TRACKS[currentTrackIndex].title}
              </div>
              <div className="text-2xl text-gray-400 mb-10">&gt; AUTHOR: {TRACKS[currentTrackIndex].artist}</div>
              
              <div className="flex flex-col sm:flex-row gap-4 mb-10">
                <button onClick={prevTrack} className="border-4 border-[#00ffff] px-6 py-4 hover:bg-[#00ffff] hover:text-[#020202] transition-colors text-2xl font-bold">
                  [ &lt;&lt; ]
                </button>
                <button onClick={togglePlay} className="border-4 border-[#ff00ff] px-8 py-4 hover:bg-[#ff00ff] hover:text-[#020202] transition-colors text-2xl font-bold flex-1 text-center">
                  {isPlaying ? '[ SUSPEND ]' : '[ EXECUTE ]'}
                </button>
                <button onClick={nextTrack} className="border-4 border-[#00ffff] px-6 py-4 hover:bg-[#00ffff] hover:text-[#020202] transition-colors text-2xl font-bold">
                  [ &gt;&gt; ]
                </button>
              </div>
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-t-4 border-[#00ffff] pt-6 gap-4">
                <div className="text-2xl flex items-center gap-4">
                  <span>&gt; STATUS:</span>
                  <span className={isPlaying ? 'text-[#00ffff] animate-pulse' : 'text-gray-500'}>
                    {isPlaying ? 'STREAMING...' : 'HALTED'}
                  </span>
                </div>
                <button onClick={() => setIsMuted(!isMuted)} className="text-[#ff00ff] hover:text-white text-2xl border-2 border-[#ff00ff] px-4 py-2 hover:bg-[#ff00ff] hover:text-[#020202] transition-colors">
                  {isMuted ? '[ AUDIO: MUTED ]' : '[ AUDIO: ACTIVE ]'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <audio 
        ref={audioRef} 
        src={TRACKS[currentTrackIndex].url} 
        onEnded={nextTrack}
        loop={false}
      />
    </div>
  );
}
