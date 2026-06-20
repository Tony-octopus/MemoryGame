import { useState } from 'react';
import './App.css';

// The 18 unique fruit and item images
const ALL_IMAGES = [
  'apple.png',
  'banana.png',
  'basketball.png',
  'broccoli.png',
  'car.png',
  'cherries.png',
  'clown.png',
  'colored-pencils.png',
  'cow.png',
  'fast-food.png',
  'helicopter.png',
  'horse.png',
  'lightbulb.png',
  'snail.png',
  'stack-of-books.png',
  'orange.png',
  'strawberry.png',
  'watermelon.png'
];

// --- Helpers (moved to module scope to keep component pure and satisfy ESLint) ---

// Helper to shuffle an array
const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// Convert speed string to milliseconds
const getSpeedTimeout = (spd) => {
  switch (spd) {
    case 'Slow': return 2000;
    case 'Medium': return 1200;
    case 'Fast': return 750;
    case 'Very Fast': return 350;
    default: return 2000;
  }
};

// Helper to determine the best column layout for grid sizing
const getGridColumns = (count) => {
  if (count <= 6) return 3;
  if (count <= 8) return 4;
  if (count <= 10) return 5;
  if (count === 12) return 4;
  if (count === 14) return 7;
  if (count === 16) return 4;
  if (count === 18) return 6;
  if (count === 20) return 5;
  if (count === 24) return 6;
  if (count === 28) return 7;
  if (count === 30) return 6;
  if (count === 32) return 8;
  if (count === 36) return 6;
  
  // Fallback factor calculation
  if (count % 6 === 0) return 6;
  if (count % 5 === 0) return 5;
  if (count % 4 === 0) return 4;
  return Math.ceil(Math.sqrt(count));
};

function App() {
  // --- Settings State ---
  const [numCards, setNumCards] = useState(6);
  const [allowedMisses, setAllowedMisses] = useState('Any');
  const [speed, setSpeed] = useState('Slow');
  const [preset, setPreset] = useState('Beginner');

  // --- Game Mechanics State ---
  // gameState can be: 'idle' (before first game), 'playing' (game in progress), 'ended' (game finished)
  const [gameState, setGameState] = useState('idle');
  const [cards, setCards] = useState([]);
  const [selectedIndices, setSelectedIndices] = useState([]);
  const [moves, setMoves] = useState(0);
  const [misses, setMisses] = useState(0);
  
  // Modal State ('win' | 'loss' | null)
  const [showModal, setShowModal] = useState(null);

  // --- Cumulative Statistics State ---
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [totalPossibleMatches, setTotalPossibleMatches] = useState(0);
  const [totalMatchesMade, setTotalMatchesMade] = useState(0);

  // Determine which cards to render: placeholders in idle state, otherwise the actual deck
  const displayCards = gameState === 'idle'
    ? Array.from({ length: numCards }, (_, i) => ({
        id: i,
        image: '',
        isFlipped: false,
        isMatched: false,
        hasBeenSeen: false,
        isPlaceholder: true
      }))
    : cards;

  // --- Setting Handlers ---
  const handlePresetChange = (selectedPreset) => {
    setPreset(selectedPreset);
    if (selectedPreset === 'Beginner') {
      setNumCards(6);
      setAllowedMisses('Any');
      setSpeed('Slow');
    } else if (selectedPreset === 'Intermediate') {
      setNumCards(12);
      setAllowedMisses('5');
      setSpeed('Medium');
    } else if (selectedPreset === 'Advanced') {
      setNumCards(16);
      setAllowedMisses('4');
      setSpeed('Fast');
    } else if (selectedPreset === 'Extreme') {
      setNumCards(32);
      setAllowedMisses('2');
      setSpeed('Very Fast');
    }
    // If Custom, we just let the user change individual drop downs
  };

  const handleNumCardsChange = (val) => {
    setNumCards(val);
    setPreset('Custom');
    setGameState('idle'); // reset to idle grid if they modify settings
  };

  const handleAllowedMissesChange = (val) => {
    setAllowedMisses(val);
    setPreset('Custom');
    setGameState('idle');
  };

  const handleSpeedChange = (val) => {
    setSpeed(val);
    setPreset('Custom');
    setGameState('idle');
  };

  // --- Game Loop Handlers ---
  const startGame = () => {
    if (gameState === 'playing') return;

    // Reset current game logs
    setMoves(0);
    setMisses(0);
    setSelectedIndices([]);

    // Select random unique images for pairs
    const pairsCount = numCards / 2;
    const shuffledImages = shuffleArray(ALL_IMAGES);
    const selectedImages = shuffledImages.slice(0, pairsCount);

    // Build pair list
    let deck = [];
    selectedImages.forEach((img, idx) => {
      deck.push({
        id: idx * 2,
        image: img,
        isFlipped: false,
        isMatched: false,
        hasBeenSeen: false
      });
      deck.push({
        id: idx * 2 + 1,
        image: img,
        isFlipped: false,
        isMatched: false,
        hasBeenSeen: false
      });
    });

    // Shuffle deck
    deck = shuffleArray(deck);
    setCards(deck);
    setGameState('playing');
    setShowModal(null);

    // Update cumulative stats immediately on round start
    setRoundsPlayed(prev => prev + 1);
    setTotalPossibleMatches(prev => prev + pairsCount);
  };

  const quitGame = () => {
    setGameState('ended');
    // Turn any currently flipped cards face-down but keep matched ones matching
    setCards(prevCards =>
      prevCards.map(c => c.isFlipped ? { ...c, isFlipped: false } : c)
    );
    setSelectedIndices([]);
  };

  const handleCardClick = (clickedIdx) => {
    // If the board is in idle state (placeholders), click starts the game
    if (gameState === 'idle') {
      startGame();
      return;
    }

    // Prevent interaction if game not playing, already selected 2, or card already matched/flipped
    if (gameState !== 'playing') return;
    if (selectedIndices.length >= 2) return;
    if (cards[clickedIdx].isFlipped || cards[clickedIdx].isMatched) return;

    // Flip the clicked card
    const updatedCards = [...cards];
    updatedCards[clickedIdx] = {
      ...updatedCards[clickedIdx],
      isFlipped: true
    };

    const nextSelected = [...selectedIndices, clickedIdx];
    setCards(updatedCards);
    setSelectedIndices(nextSelected);

    // If it's the first card in the turn
    if (nextSelected.length === 1) {
      return;
    }

    // If it's the second card in the turn
    if (nextSelected.length === 2) {
      const idx1 = nextSelected[0];
      const idx2 = nextSelected[1];
      const card1 = updatedCards[idx1];
      const card2 = updatedCards[idx2];

      const isMatch = card1.image === card2.image;

      // Update Moves count immediately
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (isMatch) {
        // MATCH MADE
        // Increment cumulative matches made in real-time
        setTotalMatchesMade(prev => prev + 1);

        setTimeout(() => {
          setCards(prevCards => {
            const newCards = [...prevCards];
            newCards[idx1] = { ...newCards[idx1], isMatched: true, isFlipped: false, hasBeenSeen: true };
            newCards[idx2] = { ...newCards[idx2], isMatched: true, isFlipped: false, hasBeenSeen: true };

            const allMatched = newCards.every(c => c.isMatched);
            if (allMatched) {
              handleGameEnd(true);
            }
            return newCards;
          });
          setSelectedIndices([]);
        }, 500); // 500ms match reveal
      } else {
        // NO MATCH
        // A miss is defined as: Card 1's match was already seen (known) before this move started,
        // and the user flips another card as Card 2.
        const card1PairIdx = updatedCards.findIndex(
          (c, idx) => idx !== idx1 && c.image === card1.image
        );
        const isCard1PairKnown = updatedCards[card1PairIdx].hasBeenSeen;

        const isMiss = isCard1PairKnown;
        const nextMisses = isMiss ? misses + 1 : misses;
        if (isMiss) {
          setMisses(nextMisses);
        }

        // Determine Allowed Misses limit
        const limit = allowedMisses === 'Any' ? Infinity : (allowedMisses === 'None' ? 0 : parseInt(allowedMisses, 10));

        if (nextMisses > limit) {
          // Exceeded allowed misses limit -> LOSS
          setTimeout(() => {
            setCards(prevCards => {
              const newCards = [...prevCards];
              // Mark both cards flipped face up and seen
              newCards[idx1] = { ...newCards[idx1], isFlipped: true, hasBeenSeen: true };
              newCards[idx2] = { ...newCards[idx2], isFlipped: true, hasBeenSeen: true };
              handleGameEnd(false);
              return newCards;
            });
            setSelectedIndices([]);
          }, getSpeedTimeout(speed));
        } else {
          // Keep playing, turn cards back after timeout
          setTimeout(() => {
            setCards(prevCards => {
              const newCards = [...prevCards];
              // Turn them back but mark them as seen
              newCards[idx1] = { ...newCards[idx1], isFlipped: false, hasBeenSeen: true };
              newCards[idx2] = { ...newCards[idx2], isFlipped: false, hasBeenSeen: true };
              return newCards;
            });
            setSelectedIndices([]);
          }, getSpeedTimeout(speed));
        }
      }
    }
  };

  const handleGameEnd = (isWin) => {
    setGameState('ended');
    // Trigger Win/Loss Modal
    setShowModal(isWin ? 'win' : 'loss');
  };

  const handleModalClose = () => {
    setShowModal(null);
    // Board state remains in the final status, game state is 'ended'.
  };

  // --- Math/Formatting Helper ---
  const calculateAccuracy = () => {
    if (totalPossibleMatches === 0) return '0%';
    return `${Math.round((totalMatchesMade / totalPossibleMatches) * 100)}%`;
  };

  // Generate range of even numbers from 6 to 36
  const numCardsOptions = [];
  for (let i = 6; i <= 36; i += 2) {
    numCardsOptions.push(i);
  }

  // Generate allowed misses dropdown options: "Any, 15, 14, 13, ... 1, None"
  const allowedMissesOptions = ['Any'];
  for (let i = 15; i >= 1; i--) {
    allowedMissesOptions.push(i.toString());
  }
  allowedMissesOptions.push('None');

  const speedOptions = ['Slow', 'Medium', 'Fast', 'Very Fast'];
  const presetOptions = ['Beginner', 'Intermediate', 'Advanced', 'Extreme', 'Custom'];

  // Card grid dimensions based on card count
  const cols = getGridColumns(numCards);
  
  // Decide grid gap & card padding based on card count density
  let gridGap = '16px';
  let cardPadding = '12px';
  if (numCards > 12 && numCards <= 20) {
    gridGap = '12px';
    cardPadding = '8px';
  } else if (numCards > 20) {
    gridGap = '8px';
    cardPadding = '6px';
  }

  return (
    <div className="app-wrapper">
      <header className="app-header">
        <h1 className="app-title">Memory Game</h1>
        <p className="app-subtitle">A warm and inviting card matching challenge</p>
      </header>

      <div className="game-layout">
        
        {/* --- Settings Section (Left 25%) --- */}
        <aside className={`section-card settings-column settings-card ${gameState === 'playing' ? 'disabled' : ''}`}>
          <h2 className="section-title">
            <span>⚙️</span> Settings
          </h2>
          <div className="settings-list">
            
            <div className="settings-group">
              <label htmlFor="num-cards-select">Number of Cards</label>
              <div className="select-wrapper">
                <select
                  id="num-cards-select"
                  className="settings-select"
                  value={numCards}
                  onChange={(e) => handleNumCardsChange(parseInt(e.target.value, 10))}
                  disabled={gameState === 'playing'}
                >
                  {numCardsOptions.map(opt => (
                    <option key={opt} value={opt}>{opt} Cards</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="settings-group">
              <label htmlFor="allowed-misses-select">Allowed Misses</label>
              <div className="select-wrapper">
                <select
                  id="allowed-misses-select"
                  className="settings-select"
                  value={allowedMisses}
                  onChange={(e) => handleAllowedMissesChange(e.target.value)}
                  disabled={gameState === 'playing'}
                >
                  {allowedMissesOptions.map(opt => (
                    <option key={opt} value={opt}>
                      {opt === 'Any' ? 'Any Misses' : opt === 'None' ? 'None (0)' : `${opt} Misses`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="settings-group">
              <label htmlFor="speed-select">Speed</label>
              <div className="select-wrapper">
                <select
                  id="speed-select"
                  className="settings-select"
                  value={speed}
                  onChange={(e) => handleSpeedChange(e.target.value)}
                  disabled={gameState === 'playing'}
                >
                  {speedOptions.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="settings-group">
              <label htmlFor="presets-select">Presets</label>
              <div className="select-wrapper">
                <select
                  id="presets-select"
                  className="settings-select"
                  value={preset}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  disabled={gameState === 'playing'}
                >
                  {presetOptions.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>

          </div>
        </aside>

        {/* --- Main Game Section (Middle 50%) --- */}
        <main className="main-game-column">
          <div className="game-board-card">
            <div 
              className="game-grid"
              style={{
                '--grid-cols': cols,
                '--grid-gap': gridGap
              }}
            >
              {displayCards.map((card, idx) => (
                <div key={card.id} className="card-socket">
                  {!card.isPlaceholder && (
                    <div 
                      className={`card-wrapper ${card.isFlipped ? 'flipped' : ''} ${card.isMatched ? 'matched' : ''}`}
                      onClick={() => handleCardClick(idx)}
                    >
                      <div className="card-inner">
                        {/* Front Face (Hidden Card / Pattern) */}
                        <div className="card-face card-front">
                          <div className="card-pattern">?</div>
                        </div>
                        {/* Back Face (Revealed Card / Image) */}
                        <div className="card-face card-back" style={{ padding: cardPadding }}>
                          <img 
                            src={`/images/${card.image}`} 
                            alt="Card symbol" 
                            className="card-image"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                  {card.isPlaceholder && (
                    <div className="card-wrapper" onClick={() => handleCardClick(idx)}>
                      <div className="card-inner">
                        <div className="card-face card-front">
                          <div className="card-pattern">?</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="play-button-container" style={{ flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <button
              id="play-game-btn"
              type="button"
              className="play-btn"
              onClick={startGame}
              disabled={gameState === 'playing'}
            >
              {gameState === 'playing' ? 'Game in Progress' : 'Play'}
            </button>
            {gameState === 'playing' && (
              <button
                id="quit-game-btn"
                type="button"
                className="quit-btn"
                onClick={quitGame}
              >
                Quit Game
              </button>
            )}
          </div>
        </main>

        {/* --- Results Section (Right 25%) --- */}
        <aside className="section-card results-column">
          <h2 className="section-title">
            <span>📊</span> Results
          </h2>
          <div className="results-flex">
            
            {/* Top Card: Current Game Stats */}
            <div className="results-card-inner">
              <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem' }}>Current Round</h3>
              <div className="results-row">
                <span className="results-label">Moves</span>
                <span className="results-value">{moves}</span>
              </div>
              <div className="results-row">
                <span className="results-label">Misses</span>
                <span className="results-value accent-value">{misses}</span>
              </div>
            </div>

            {/* Bottom Card: Cumulative Stats */}
            <div className="results-card-inner">
              <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem' }}>Overall Stats</h3>
              <div className="results-row">
                <span className="results-label">Accuracy</span>
                <span className="results-value secondary-value">{calculateAccuracy()}</span>
              </div>
              <div className="results-row">
                <span className="results-label">Rounds Played</span>
                <span className="results-value">{roundsPlayed}</span>
              </div>
            </div>

          </div>
        </aside>

      </div>

      {/* --- Win / Loss Modals --- */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <span className="modal-icon">{showModal === 'win' ? '🎉' : '🍎'}</span>
            <h2 className={`modal-title ${showModal === 'loss' ? 'loss' : ''}`}>
              {showModal === 'win' ? 'Congratulations!' : 'Nice Try!'}
            </h2>
            
            <p className="modal-subtext">
              {showModal === 'win' 
                ? `Wonderful memory! You successfully matched all pairs.`
                : `You exceeded the allowed misses limit for this round.`}
            </p>

            <div className="modal-stats-list">
              <div className="modal-stat-item">
                <span className="modal-stat-label">Moves Made</span>
                <span className="modal-stat-value">{moves}</span>
              </div>
              <div className="modal-stat-item">
                <span className="modal-stat-label">Total Misses</span>
                <span className="modal-stat-value accent-value">{misses}</span>
              </div>
              <div className="modal-stat-item">
                <span className="modal-stat-label">Pairs Found</span>
                <span className="modal-stat-value secondary-value">
                  {cards.filter(c => c.isMatched).length / 2} / {numCards / 2}
                </span>
              </div>
            </div>

            <button
              id="modal-done-btn"
              type="button"
              className="modal-btn"
              onClick={handleModalClose}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
