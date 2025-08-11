import React, { useState, useEffect } from "react";
import "./BetModal.css";

const BetModal = ({ open, onClose, fight, balance, onPlaceBet }) => {
  const [selectedFighter, setSelectedFighter] = useState(null);
  const [wager, setWager] = useState("");
  const [toWin, setToWin] = useState("");
  const [odds, setOdds] = useState(0);

  useEffect(() => {
    if (fight) setSelectedFighter(fight.fighter1);
  }, [fight]);

  // Update odds in real time based on selected fighter and fight prop
  useEffect(() => {
    if (!fight || !selectedFighter) return;
    if (selectedFighter.name === fight.fighter1.name) {
      setOdds(fight.odds1);
    } else {
      setOdds(fight.odds2);
    }
  }, [fight, selectedFighter]);

  if (!open || !fight) return null;

  const otherFighter = selectedFighter && fight.fighter1.name === selectedFighter.name ? fight.fighter2 : fight.fighter1;

  // Helper to convert American odds to decimal odds
  function americanToDecimal(odds) {
    const n = Number(odds);
    if (n > 0) return (1 + (n / 100)).toFixed(2); // e.g., +200 -> 3.00
    if (n < 0) return (1 + (100 / Math.abs(n))).toFixed(2);
    return '1.00';
  }

  // Calculate toWin based on wager and odds
  const handleWagerChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, "");
    setWager(value);
    if (!value) {
      setToWin("");
      return;
    }
    const wagerNum = parseFloat(value);
    
    // Parse American odds (remove + or - prefix)
    const oddsStr = String(odds);
    const oddsNum = oddsStr.startsWith('+') ? parseInt(oddsStr.slice(1)) : parseInt(oddsStr);
    
    // Calculate profit based on American odds
    let profit;
    if (oddsNum > 0) {
      // Positive odds: profit = wager * (odds / 100)
      profit = wagerNum * (oddsNum / 100);
    } else if (oddsNum < 0) {
      // Negative odds: profit = wager * (100 / Math.abs(odds))
      profit = wagerNum * (100 / Math.abs(oddsNum));
    } else {
      profit = 0;
    }
    
    setToWin(profit ? profit.toFixed(2) : "");
  };

  // Calculate wager based on toWin and odds
  const handleToWinChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, "");
    setToWin(value);
    if (!value) {
      setWager("");
      return;
    }
    const toWinNum = parseFloat(value);
    
    // Parse American odds (remove + or - prefix)
    const oddsStr = String(odds);
    const oddsNum = oddsStr.startsWith('+') ? parseInt(oddsStr.slice(1)) : parseInt(oddsStr);
    
    // Calculate wager based on desired profit and American odds
    let wager;
    if (oddsNum > 0) {
      // Positive odds: wager = profit / (odds / 100)
      wager = toWinNum / (oddsNum / 100);
    } else if (oddsNum < 0) {
      // Negative odds: wager = profit / (100 / Math.abs(odds))
      wager = toWinNum / (100 / Math.abs(oddsNum));
    } else {
      wager = 0;
    }
    
    setWager(wager ? wager.toFixed(2) : "");
  };

  const handlePlaceBet = () => {
    if (wager && parseFloat(wager) > 0 && parseFloat(wager) <= balance) {
      onPlaceBet(parseFloat(wager), selectedFighter);
      setWager("");
      setToWin("");
    }
  };

  return (
    <div className="bet-modal__overlay">
      <div className="bet-modal__container">
        <button className="bet-modal__close" onClick={onClose}>&times;</button>
        <h2 className="bet-modal__title">Bet on {selectedFighter ? selectedFighter.name : ""}</h2>
        <div className="bet-modal__matchup">
          <button
            className={`bet-modal__fighter bet-modal__fighter--select ${selectedFighter && selectedFighter.name === fight.fighter1.name ? "selected" : ""}`}
            onClick={() => setSelectedFighter(fight.fighter1)}
          >
            {fight.fighter1.name}
          </button>
          <span className="bet-modal__vs">vs</span>
          <button
            className={`bet-modal__fighter bet-modal__fighter--select ${selectedFighter && selectedFighter.name === fight.fighter2.name ? "selected" : ""}`}
            onClick={() => setSelectedFighter(fight.fighter2)}
          >
            {fight.fighter2.name}
          </button>
        </div>
        <div className="bet-modal__inputs">
          <div className="bet-modal__input-group">
            <label>WAGER</label>
            <input type="text" value={wager} onChange={handleWagerChange} placeholder="" />
          </div>
          <div className="bet-modal__input-group">
            <label>TO WIN</label>
            <input type="text" value={toWin} onChange={handleToWinChange} placeholder="" />
            <span style={{ color: '#8fa1c7', fontSize: '0.95rem', marginTop: 4 }}>c</span>
          </div>
        </div>
        <div className="bet-modal__info">
          <span>Odds: {Number(odds) > 0 ? `+${Number(odds)}` : Number(odds)}</span>
          <span>Balance: <b>{balance} c</b></span>
        </div>
        <button className="bet-modal__place-btn" onClick={handlePlaceBet} disabled={!wager || parseFloat(wager) > balance}>Place Bet</button>
      </div>
    </div>
  );
};

export default BetModal; 