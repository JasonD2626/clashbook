import React, { useEffect, useState, useRef } from "react";
import "./FightCard.css";

const getRandomViewerDelta = () => {
  // Simulate a realistic viewer change: -10 to +20 viewers per update
  return Math.floor(Math.random() * 31) - 10;
};

const getRandomInterval = () => Math.floor(Math.random() * 4000) + 2000; // 2000-6000ms

const SMOOTH_STEP = 7; // viewers per animation frame
const SMOOTH_INTERVAL = 20; // ms per animation frame

const FightCard = ({
  status, // 'live' or 'upcoming'
  viewers,
  title,
  odds1,
  odds2,
  fighter1,
  fighter2,
  creator,
  pot,
  lastEvent,
  disabled,
  timeLeft,
  onBetClick,
  yourBet,
  isFinished
}) => {
  const [targetViewers, setTargetViewers] = useState(viewers);
  const [displayViewers, setDisplayViewers] = useState(viewers);
  const animRef = useRef();
  const intervalRef = useRef();

  // Update targetViewers at random intervals for live fights
  useEffect(() => {
    if (status !== 'live') return;
    setTargetViewers(viewers);
    setDisplayViewers(viewers);
    let stopped = false;
    function scheduleNext() {
      if (stopped) return;
      intervalRef.current = setTimeout(() => {
        setTargetViewers(v => Math.max(0, v + getRandomViewerDelta()));
        scheduleNext();
      }, getRandomInterval());
    }
    scheduleNext();
    return () => {
      stopped = true;
      clearTimeout(intervalRef.current);
    };
  }, [status, viewers]);

  // Animate displayViewers toward targetViewers smoothly
  useEffect(() => {
    if (status !== 'live') return;
    if (displayViewers === targetViewers) return;
    let stopped = false;
    function animate() {
      setDisplayViewers(prev => {
        if (prev === targetViewers) return prev;
        const diff = targetViewers - prev;
        const step = Math.abs(diff) < SMOOTH_STEP ? diff : Math.sign(diff) * SMOOTH_STEP;
        return prev + step;
      });
      if (!stopped && displayViewers !== targetViewers) {
        animRef.current = setTimeout(animate, SMOOTH_INTERVAL);
      }
    }
    animRef.current = setTimeout(animate, SMOOTH_INTERVAL);
    return () => {
      stopped = true;
      clearTimeout(animRef.current);
    };
  }, [targetViewers, displayViewers, status]);

  const display = status === 'live' ? displayViewers : viewers;
  const viewersLabel = status === 'live' ? 'Viewers' : 'Viewers Waiting';

  // Format timer as mm:ss
  function formatTimer(seconds) {
    if (typeof seconds !== 'number' || isNaN(seconds)) return '';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // Helper to convert American odds to decimal odds
  function americanToDecimal(odds) {
    const n = Number(odds);
    if (n > 0) return 1 + (n / 100);
    if (n < 0) return 1 + (100 / Math.abs(n));
    return 1;
  }

  return (
    <div className={`fightcard ${status === 'live' ? 'fightcard--live' : ''} ${status === 'ended' ? 'fightcard--ended' : ''}`}>  
      <div className="fightcard__header">
        <span className={`fightcard__status ${status === 'live' ? 'fightcard__status--live' : ''}`}>
          {status === 'live' ? '● Live Now' : isFinished ? 'Match Finished' : `Starts in ${timeLeft}`}
        </span>
        {!isFinished && <span className="fightcard__viewers">{display.toLocaleString()} {viewersLabel}</span>}
        {status === 'live' && (
          <span className="fightcard__timer">
            <span className="fightcard__timer-dot" />
            <b>{formatTimer(timeLeft ?? 60)}</b>
          </span>
        )}
      </div>
      <div className="fightcard__title">{title}</div>
      <div className="fightcard__odds">
        <span className="fightcard__odds1">{formatOdds(odds1)}</span>
        <span className="fightcard__odds-sep">|</span>
        <span className="fightcard__odds2">{formatOdds(odds2)}</span>
      </div>
      <div className="fightcard__meta">
        <span className="fightcard__creator">Created by: <b>{creator}</b></span>
        <span className="fightcard__pot">Pot: {pot} coins</span>
      </div>
      {status === 'live' && lastEvent && (
        <div className="fightcard__last-event">Last Event: <span>“{lastEvent}”</span></div>
      )}
      {yourBet && (
        <div className="fightcard__yourbet">
          <b>Your Bet:</b> {yourBet.amount}c on {yourBet.fighter.name} @ {formatOdds(yourBet.odds)}
          <div style={{marginTop: 4, color: '#1ed760', fontSize: 14}}>
            <b>Max Payout: {Math.round(yourBet.amount * americanToDecimal(yourBet.odds))}c</b>
          </div>
          {status === 'ended' && (
            <div style={{marginTop: 6}}>
              {(() => {
                console.log(`🎭 FIGHT CARD: ${title}, Status: ${status}, YourBet:`, yourBet);
                const decOdds = americanToDecimal(yourBet.odds);
                const totalReturn = Math.round(yourBet.amount * decOdds);
                
                if (yourBet.paid && yourBet.won === true) {
                  return (
                    <div style={{color: '#1ed760', fontWeight: 700, fontSize: 14}}>
                      🎉 You won! Total return: {totalReturn}c
                    </div>
                  );
                } else if (yourBet.paid && yourBet.won === false) {
                  // Extract winner from lastEvent for display
                  let winner = 'opponent';
                  if (lastEvent && lastEvent.startsWith('Winner: ')) {
                    winner = lastEvent.replace('Winner: ', '').replace('!', '');
                  }
                  return (
                    <div style={{color: '#e53935', fontWeight: 700, fontSize: 14}}>
                      💔 You lost - {winner} won
                    </div>
                  );
                } else {
                  return (
                    <div style={{color: '#bfc9db', fontSize: 14}}>
                      Fight ended - Processing results...
                    </div>
                  );
                }
              })()}
            </div>
          )}
        </div>
      )}
      <div className="fightcard__actions">
        {!isFinished && (
          <button className="fightcard__bet-btn" onClick={() => onBetClick && onBetClick(fighter1, fighter2)} disabled={disabled}>Bet Now</button>
        )}
      </div>
    </div>
  );
};

// Helper to format odds with a single '+' if positive
function formatOdds(odds) {
  const n = Number(odds);
  if (isNaN(n)) return odds;
  if (n > 0) return `+${n}`;
  return `${n}`;
}

export default FightCard; 