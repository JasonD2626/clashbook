import React from "react";
import "../App.css";

const BetSlip = ({ bets, onClearBets }) => {
  return (
    <div className="bet-slip">
      <h2>Bet Slip</h2>
      {bets.length === 0 ? (
        <p>No bets placed yet.</p>
      ) : (
        <ul>
          {bets.map((bet, idx) => (
            <li key={idx}>
              <strong>{bet.fighter.name}</strong> (Odds: {bet.fighter.odds})<br />
              Stake: 100 | Potential Return: {100 * bet.fighter.odds}
            </li>
          ))}
        </ul>
      )}
      <button onClick={onClearBets} disabled={bets.length === 0}>
        Clear Bets
      </button>
    </div>
  );
};

export default BetSlip; 