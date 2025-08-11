import React, { useEffect, useState, useRef } from "react";
import "./App.css";
import Header from "./components/Header";
import FightCard from "./components/FightCard";
import { generateFights } from "./utils/fightUtils";
import BetModal from "./components/BetModal";

const FIGHTS_RESET_KEY = 'clashbook_fights_reset_time';
const FIGHTS_DATA_KEY = 'clashbook_fights_data';
const BALANCE_KEY = 'clashbook_balance';
const RESET_INTERVAL = 24 * 60 * 60; // 24 hours in seconds

const getRandomCountdown = () => Math.floor(Math.random() * 91) + 30; // 30-120 seconds
const getRandomViewers = () => Math.floor(Math.random() * 1100); // 0-1099 viewers
const getRandomPot = () => Math.floor(Math.random() * 10000) + 1000; // 1,000 - 10,999 coins
const getRandomCreator = () => {
  const handles = [
    "@TheRealFightGod", "@TheIceMan", "@ShinobiMaster", "@MMAFanatic", "@AnimeKing", "@GameMaster", "@ComicChamp", "@MovieBuff"
  ];
  return handles[Math.floor(Math.random() * handles.length)];
};

function getRandomEvent(fighter1, fighter2) {
  const events = [
    `${fighter1} lands a powerful strike on ${fighter2}`,
    `${fighter2} dodges and counters with a quick jab!`,
    `${fighter1} attempts a takedown, but ${fighter2} resists!`,
    `${fighter2} unleashes a special move!`,
    `${fighter1} taunts ${fighter2} in the arena.`,
    `${fighter2} is on the defensive!`,
    `${fighter1} and ${fighter2} are circling each other, looking for an opening.`,
    `${fighter2} stuns the crowd with a surprise attack!`,
    `${fighter1} is gaining momentum!`,
    `Both fighters are showing incredible stamina!`,
    `${fighter2} lands a critical hit!`,
    `${fighter1} narrowly avoids a knockout!`,
    `${fighter2} is bleeding but still fighting!`,
    `${fighter1} is looking for the finish!`,
    `The crowd is going wild as ${fighter1} and ${fighter2} exchange blows!`
  ];
  return events[Math.floor(Math.random() * events.length)];
}

function formatCountdown(seconds) {
  if (typeof seconds !== 'number' || isNaN(seconds) || seconds < 0) return '0:00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function createFightObj(pair, status = "upcoming") {
  const [f1, f2] = pair;
  // Generate American odds consistently
  const [odds1, odds2] = recalcOdds(0, 0); // Start with 0 momentum for both
  return {
    status,
    viewers: getRandomViewers(),
    title: `${f1.name} vs. ${f2.name}`,
    odds1: odds1 > 0 ? `+${odds1}` : `${odds1}`,
    odds2: odds2 > 0 ? `+${odds2}` : `${odds2}`,
    creator: getRandomCreator(),
    pot: getRandomPot(),
    lastEvent: status === "live" ? getRandomEvent(f1.name, f2.name) : null,
    fighter1: { ...f1 },
    fighter2: { ...f2 },
    momentum1: 0,
    momentum2: 0,
    disabled: false,
    timeLeft: status === "upcoming" ? getRandomCountdown() : 60 // 1 min for live
  };
}

function recalcOdds(momentum1, momentum2) {
  // Odds based on momentum (higher momentum = better odds)
  // Use a softmax-like function for realism
  const base = 0.95;
  const exp1 = Math.exp(momentum1 / 10);
  const exp2 = Math.exp(momentum2 / 10);
  let p1 = exp1 / (exp1 + exp2);
  let p2 = exp2 / (exp1 + exp2);
  p1 = p1 * base;
  p2 = p2 * base;
  
  // Convert to American odds
  const odds1 = p1 <= 0.5 ? Math.round((1 - p1) / p1 * 100) : -Math.round(p1 / (1 - p1) * 100);
  const odds2 = p2 <= 0.5 ? Math.round((1 - p2) / p2 * 100) : -Math.round(p2 / (1 - p2) * 100);
  
  return [odds1, odds2];
}

function getNextResetTime() {
  return Math.floor(Date.now() / 1000) + RESET_INTERVAL;
}

function loadFightsFromStorage() {
  const fights = localStorage.getItem(FIGHTS_DATA_KEY);
  if (!fights) return null;
  try {
    return JSON.parse(fights);
  } catch {
    return null;
  }
}

function saveFightsToStorage(fights) {
  localStorage.setItem(FIGHTS_DATA_KEY, JSON.stringify(fights));
}

function loadResetTimeFromStorage() {
  const t = localStorage.getItem(FIGHTS_RESET_KEY);
  return t ? parseInt(t, 10) : null;
}

function saveResetTimeToStorage(time) {
  localStorage.setItem(FIGHTS_RESET_KEY, String(time));
}

const BETS_KEY = 'clashbook_bets';

function loadBetsFromStorage() {
  const bets = localStorage.getItem(BETS_KEY);
  if (!bets) return [];
  try {
    return JSON.parse(bets);
  } catch {
    return [];
  }
}

function saveBetsToStorage(bets) {
  localStorage.setItem(BETS_KEY, JSON.stringify(bets));
}

function saveBalanceToStorage(balance) {
  localStorage.setItem(BALANCE_KEY, balance.toString());
}

function loadBalanceFromStorage() {
  const stored = localStorage.getItem(BALANCE_KEY);
  return stored ? parseInt(stored, 10) : 570; // Default to 570 if no stored balance
}

function App() {
  // Clear localStorage on first load to reset everything
  useEffect(() => {
    // Only clear on first load, not on every render
    const hasCleared = localStorage.getItem('clashbook_initialized');
    if (!hasCleared) {
      localStorage.removeItem(BETS_KEY);
      localStorage.removeItem(FIGHTS_DATA_KEY); // Clear old fights data
      localStorage.removeItem(FIGHTS_RESET_KEY); // Clear reset time to force regeneration
      localStorage.setItem('clashbook_initialized', 'true');
      // Note: NOT clearing balance anymore to persist winnings
      console.log('[RESET] Cleared localStorage data except balance');
    }
  }, []);

  // Add state for reset countdown
  const [resetTime, setResetTime] = useState(() => {
    const stored = loadResetTimeFromStorage();
    if (stored && stored > Math.floor(Date.now() / 1000)) return stored;
    const next = getNextResetTime();
    saveResetTimeToStorage(next);
    return next;
  });

  // Fights state, persistent
  const [fights, setFights] = useState(() => {
    const now = Math.floor(Date.now() / 1000);
    const storedReset = loadResetTimeFromStorage();
    const storedFights = loadFightsFromStorage();
    if (storedReset && storedFights && storedReset > now) {
      console.log(`📂 [LOAD] Loaded ${storedFights.length} fights from storage:`, storedFights.map(f => `${f.title} (${f.status}, ${f.timeLeft}s)`));
      return storedFights;
    }
    // Generate new fights
    const pairs = generateFights(4);
    const newFights = [
      createFightObj(pairs[0], "live"),
      ...pairs.slice(1).map(pair => createFightObj(pair, "upcoming"))
    ];
    console.log(`🎯 [INIT] Created ${newFights.length} fights:`, newFights.map(f => `${f.title} (${f.status}, ${f.timeLeft}s)`));
    saveFightsToStorage(newFights);
    saveResetTimeToStorage(getNextResetTime());
    return newFights;
  });

  // Persist bets state (move this up before any useEffect that uses bets)
  const [bets, setBets] = useState(() => loadBetsFromStorage());

  // Load balance from localStorage, default to 570 if not found
  const [balance, setBalance] = useState(() => loadBalanceFromStorage());
  
  // Wrap setBalance to track all changes
  const trackedSetBalance = (newValueOrFunction) => {
    setBalance(prevBalance => {
      const newBalance = typeof newValueOrFunction === 'function' 
        ? newValueOrFunction(prevBalance) 
        : newValueOrFunction;
      
      console.log(`🔍 BALANCE CHANGE: ${prevBalance}c → ${newBalance}c (${newBalance > prevBalance ? '+' : ''}${newBalance - prevBalance}c)`);
      console.trace('Balance change source:');
      
      return newBalance;
    });
  };
  const prevBalanceRef = useRef(balance);
  const [recentResult, setRecentResult] = useState(null);
  const [recentResultFading, setRecentResultFading] = useState(false);
  const recentResultTimer = useRef();
  const recentResultFadeTimer = useRef();

  // Reset countdown state
  const [resetCountdown, setResetCountdown] = useState(() => resetTime - Math.floor(Date.now() / 1000));

  // Update countdown every second
  useEffect(() => {
    const interval = setInterval(() => {
      setResetCountdown(resetTime - Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [resetTime]);

  // Reset fights if countdown hits zero
  useEffect(() => {
    if (resetCountdown <= 0) {
      handleResetFights();
    }
    // eslint-disable-next-line
  }, [resetCountdown]);

  // Save fights to storage on change
  useEffect(() => {
    saveFightsToStorage(fights);
  }, [fights]);

  // Save reset time to storage on change
  useEffect(() => {
    saveResetTimeToStorage(resetTime);
  }, [resetTime]);

  // Save bets to storage on change
  useEffect(() => {
    saveBetsToStorage(bets);
  }, [bets]);

  // Save balance to storage on change
  useEffect(() => {
    saveBalanceToStorage(balance);
  }, [balance]);

  // Debug: Log balance changes
  useEffect(() => {
    console.log(`[BALANCE DEBUG] Current balance: ${balance}c`);
  }, [balance]);

  // Fights reset handler
  function handleResetFights() {
    console.log(`🔄 [RESET] Resetting all fights`);
    const pairs = generateFights(4);
    const newFights = [
      createFightObj(pairs[0], "live"),
      ...pairs.slice(1).map(pair => createFightObj(pair, "upcoming"))
    ];
    console.log(`🔄 [RESET] Created ${newFights.length} new fights:`, newFights.map(f => `${f.title} (${f.status}, ${f.timeLeft}s)`));
    setFights(newFights);
    const next = getNextResetTime();
    setResetTime(next);
    setResetCountdown(next - Math.floor(Date.now() / 1000));
  }

  // Fight simulation: AI events, odds, and momentum
  useEffect(() => {
    const eventInterval = setInterval(() => {
      setFights(fights => fights.map((fight, idx) => {
        if (idx !== 0 || fight.status !== "live" || fight.timeLeft <= 0) return fight;
        // Randomly pick which fighter "wins" the event
        const winner = Math.random() < 0.5 ? 1 : 2;
        let momentum1 = fight.momentum1;
        let momentum2 = fight.momentum2;
        if (winner === 1) momentum1 += Math.floor(Math.random() * 3) + 1;
        else momentum2 += Math.floor(Math.random() * 3) + 1;
        // Update odds
        const [odds1, odds2] = recalcOdds(momentum1, momentum2);
        // New event text
        const lastEvent = getRandomEvent(fight.fighter1.name, fight.fighter2.name);
        return {
          ...fight,
          momentum1,
          momentum2,
          odds1: odds1 > 0 ? `+${odds1}` : `${odds1}`,
          odds2: odds2 > 0 ? `+${odds2}` : `${odds2}`,
          lastEvent
        };
      }));
    }, 15000); // every 15 seconds
    return () => clearInterval(eventInterval);
  }, []);

  // Remove all previous timer intervals for live and upcoming fights
  // Replace with a single interval for all fight countdowns and transitions
  useEffect(() => {
    const interval = setInterval(() => {
      setFights(fights => {
        // Decrement timeLeft for all fights that are not ended
        let updated = fights.map(fight => {
          if ((fight.status === 'upcoming' || fight.status === 'live') && fight.timeLeft > 0) {
            const newTimeLeft = fight.timeLeft - 1;
            console.log(`⏰ [COUNTDOWN] ${fight.title} (${fight.status}): ${fight.timeLeft}s → ${newTimeLeft}s`);
            return { ...fight, timeLeft: newTimeLeft };
          }
          // Force-end any live fight stuck at 0 without proper ending
          if (fight.status === 'live' && fight.timeLeft <= 0 && !fight.endTime) {
            console.log(`🚨 [FORCE END] ${fight.title} stuck at 0, force ending`);
            return {
              ...fight,
              status: 'ended',
              lastEvent: `Winner: ${fight.momentum1 > fight.momentum2 ? fight.fighter1.name : fight.fighter2.name}!`,
              disabled: true,
              endTime: Date.now(),
              payoutsProcessed: true
            };
          }
          return { ...fight };
        });

        // Count number of live fights and collect all live fighters
        let liveFights = updated.filter(f => f.status === 'live');
        let liveCount = liveFights.length;
        let liveFighterNames = new Set();
        liveFights.forEach(f => {
          liveFighterNames.add(f.fighter1.name);
          liveFighterNames.add(f.fighter2.name);
        });

        // Promote upcoming fights at 0 to live, up to 2 total, and only if no fighter is already in a live fight
        for (let i = 0; i < updated.length && liveCount < 2; i++) {
          const fight = updated[i];
          if (fight.status === 'upcoming' && fight.timeLeft <= 0) {
            // Check for fighter duplication
            if (!liveFighterNames.has(fight.fighter1.name) && !liveFighterNames.has(fight.fighter2.name)) {
              console.log(`🎬 [PROMOTE] ${fight.title} promoted from upcoming to live (60s)`);
              updated[i] = {
                ...fight,
                status: 'live',
                lastEvent: getRandomEvent(fight.fighter1.name, fight.fighter2.name),
                timeLeft: 60 // 1 min for live
              };
              liveCount++;
              liveFighterNames.add(fight.fighter1.name);
              liveFighterNames.add(fight.fighter2.name);
            }
          }
        }

        // Ensure at least one live fight at all times (with no fighter duplication)
        if (liveCount === 0) {
          // Find any upcoming fight (prioritize those at 0 or below, then any upcoming)
          let promotedFight = false;
          
          // First try fights at 0 or below
          for (let i = 0; i < updated.length && !promotedFight; i++) {
            const fight = updated[i];
            if (fight.status === 'upcoming' && fight.timeLeft <= 0) {
              if (!liveFighterNames.has(fight.fighter1.name) && !liveFighterNames.has(fight.fighter2.name)) {
                console.log(`🎬 [PROMOTE] ${fight.title} promoted from upcoming to live (60s) - fallback`);
                updated[i] = {
                  ...fight,
                  status: 'live',
                  lastEvent: getRandomEvent(fight.fighter1.name, fight.fighter2.name),
                  timeLeft: 60 // 1 min for live
                };
                liveCount++;
                liveFighterNames.add(fight.fighter1.name);
                liveFighterNames.add(fight.fighter2.name);
                promotedFight = true;
              }
            }
          }
          
          // If no fight at 0 could be promoted, try any upcoming fight
          if (!promotedFight) {
            for (let i = 0; i < updated.length && !promotedFight; i++) {
              const fight = updated[i];
              if (fight.status === 'upcoming') {
                if (!liveFighterNames.has(fight.fighter1.name) && !liveFighterNames.has(fight.fighter2.name)) {
                  console.log(`🎬 [PROMOTE] ${fight.title} promoted from upcoming to live (60s) - emergency`);
                  updated[i] = {
                    ...fight,
                    status: 'live',
                    lastEvent: getRandomEvent(fight.fighter1.name, fight.fighter2.name),
                    timeLeft: 60 // 1 min for live
                  };
                  liveCount++;
                  liveFighterNames.add(fight.fighter1.name);
                  liveFighterNames.add(fight.fighter2.name);
                  promotedFight = true;
                }
              }
            }
          }
        }

        // 2. Any 'live' fight that hits 0 ends and is replaced by a new upcoming fight
        let fightsToAdd = 0;
        updated = updated.map(fight => {
          if (fight.status === 'live' && fight.timeLeft === 0) {
            console.log(`🏁 [FIGHT END] ${fight.title} reached 0 time, processing payout...`);
            // Skip payout processing if already processed, but still end the fight
            if (fight.payoutsProcessed) {
              console.log(`⏭️ [FIGHT END] ${fight.title} payouts already processed, ending fight`);
              fightsToAdd++;
              return {
                ...fight,
                status: 'ended',
                lastEvent: `Winner: ${fight.momentum1 > fight.momentum2 ? fight.fighter1.name : fight.fighter2.name}!`,
                disabled: true,
                endTime: Date.now()
              };
            }
            
            // Payout for live fight
            const winner = fight.momentum1 > fight.momentum2 ? fight.fighter1.name : fight.fighter2.name;
            console.log(`🏁 FIGHT ENDED: ${fight.title}, Winner: ${winner}`);
            
            setBets(bets => {
              console.log(`📊 Processing bets for ${fight.title}:`, bets.filter(b => b.fightTitle === fight.title));
              const unpaidBets = bets.filter(b => b.fightTitle === fight.title && !b.paid);
              if (unpaidBets.length === 0) {
                console.log(`⏭️ No unpaid bets for ${fight.title}, skipping payout`);
                return bets;
              }
              
              let totalPayout = 0;
              let resultToShow = null;
              let payoutProcessed = false; // Flag to ensure single payout
              const newBets = bets.map(bet => {
                if (bet.fightTitle === fight.title && !bet.paid && !payoutProcessed) {
                  console.log(`💰 Processing bet: ${bet.fighter.name} vs Winner: ${winner}`);
                  console.log(`💰 Bet details:`, bet);
                  if (bet.fighter.name === winner) {
                    // Winning bet - pay out
                    const oddsStr = String(bet.odds);
                    const oddsNum = oddsStr.startsWith('+') ? parseInt(oddsStr.slice(1)) : parseInt(oddsStr);
                    let profit;
                    if (oddsNum > 0) {
                      profit = Math.round(bet.amount * (oddsNum / 100));
                    } else {
                      profit = Math.round(bet.amount * (100 / Math.abs(oddsNum)));
                    }
                    const totalReturn = bet.amount + profit;
                    totalPayout += totalReturn;
                    payoutProcessed = true; // Mark as processed
                    resultToShow = {
                      type: 'win',
                      fightTitle: fight.title,
                      amount: totalReturn,
                      profit,
                      winner,
                    };
                    console.log(`🎉 WIN: ${bet.fighter.name} - Bet: ${bet.amount}c, Odds: ${bet.odds}, Profit: ${profit}c, Total Return: ${totalReturn}c`);
                    return { ...bet, paid: true, won: true };
                  } else {
                    // Losing bet - mark as paid but no payout
                    payoutProcessed = true; // Mark as processed
                    resultToShow = {
                      type: 'lose',
                      fightTitle: fight.title,
                      amount: 0,
                      profit: 0,
                      winner,
                    };
                    console.log(`💔 LOSS: ${bet.fighter.name}`);
                    return { ...bet, paid: true, won: false };
                  }
                } else if (bet.fightTitle === fight.title && bet.paid) {
                  console.log(`⏭️ Bet already processed for ${fight.title}`);
                }
                return bet;
              });
              if (totalPayout > 0) {
                console.log(`💰 FINAL CALCULATION: Adding ${totalPayout}c total return to balance`);
                trackedSetBalance(bal => {
                  const newBal = bal + totalPayout;
                  console.log(`[PAYOUT DEBUG] Current balance: ${bal}c`);
                  console.log(`[PAYOUT DEBUG] Adding total return: ${totalPayout}c`);
                  console.log(`[PAYOUT DEBUG] New balance should be: ${bal + totalPayout}c`);
                  console.log(`[PAYOUT DEBUG] Actual new balance: ${newBal}c`);
                  console.log(`💰 BALANCE UPDATED: ${bal}c + ${totalPayout}c = ${newBal}c`);
                  return newBal;
                });
              } else {
                console.log(`[PAYOUT] No payout for this fight`);
              }
              console.log(`✅ Bets processed, total payout: ${totalPayout}c`);
              if (resultToShow) {
                setRecentResult(resultToShow);
                setRecentResultFading(false);
                if (recentResultTimer.current) clearTimeout(recentResultTimer.current);
                if (recentResultFadeTimer.current) clearTimeout(recentResultFadeTimer.current);
                recentResultFadeTimer.current = setTimeout(() => setRecentResultFading(true), 25000); // fade after 25s
                recentResultTimer.current = setTimeout(() => setRecentResult(null), 30000);
              }
              return newBets;
            });
            fightsToAdd++;
            return {
              ...fight,
              status: 'ended',
              lastEvent: `Winner: ${winner}!`,
              disabled: true,
              endTime: Date.now(), // Track when fight ended
              payoutsProcessed: true // Mark payouts as processed
            };
          }
          return fight;
        });

        // Remove ended fights after 30 seconds and add new upcoming fights to keep 4
        const now = Date.now();
        const fightsToRemove = updated.filter(f => f.status === 'ended' && f.endTime && (now - f.endTime > 30000));
        if (fightsToRemove.length > 0) {
          console.log(`🗑️ [REMOVE] Removing ${fightsToRemove.length} ended fights`);
        }
        updated = updated.filter(f => !(f.status === 'ended' && f.endTime && (now - f.endTime > 30000)));
        
        for (let i = 0; i < fightsToAdd; i++) {
          const pairs = generateFights(1);
          const newFight = createFightObj(pairs[0], 'upcoming');
          console.log(`🆕 [NEW FIGHT] Added ${newFight.title} with ${newFight.timeLeft}s countdown`);
          updated.push(newFight);
        }
        
        // Always keep only 4 fights (but allow ended fights to stay temporarily)
        if (updated.length > 4 && updated.filter(f => f.status !== 'ended').length >= 4) {
          // Only remove if we have enough non-ended fights
          const endedFights = updated.filter(f => f.status === 'ended');
          const nonEndedFights = updated.filter(f => f.status !== 'ended');
          updated = [...endedFights, ...nonEndedFights.slice(0, 4)];
        }
        return updated;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Dynamic last event for live fight
  const eventTimer = useRef();
  useEffect(() => {
    function updateEvent() {
      setFights(fights => fights.map((fight, idx) => {
        if (idx === 0 && fight.status === "live") {
          return {
            ...fight,
            lastEvent: getRandomEvent(fight.fighter1.name, fight.fighter2.name)
          };
        }
        return fight;
      }));
    }
    eventTimer.current = setInterval(updateEvent, 30000); // every 30 seconds
    return () => clearInterval(eventTimer.current);
  }, []);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFight, setSelectedFight] = useState(null);
  const [selectedFighter, setSelectedFighter] = useState(null);

  const handleBetClick = (fighter1, fighter2, fight) => {
    setSelectedFight(fight);
    setSelectedFighter(fighter1); // Default to fighter1, can add selection UI later
    setModalOpen(true);
  };

  const handlePlaceBet = (wager, fighter) => {
    console.log(`[BET DEBUG] About to place bet: ${wager}c on ${fighter.name}`);
    console.log(`[BET DEBUG] Current balance before bet: ${balance}c`);
    trackedSetBalance(bal => {
      const newBal = bal - wager;
      console.log(`[BET DEBUG] Subtracting wager: ${wager}c from ${bal}c`);
      console.log(`[BET DEBUG] New balance after bet: ${newBal}c`);
      return newBal;
    });
    setModalOpen(false);
    setBets(bets => {
      // Only allow one bet per fight
      const filtered = bets.filter(b => b.fightTitle !== selectedFight.title);
      const newBet = {
        fightTitle: selectedFight.title,
        fighter,
        amount: wager,
        odds: fighter.name === selectedFight.fighter1.name ? selectedFight.odds1 : selectedFight.odds2
      };
      const updatedBets = [...filtered, newBet];
      console.log(`[BET DEBUG] Placed bet:`, newBet);
      return updatedBets;
    });
  };

  useEffect(() => {
    // Clean up timer on unmount
    return () => {
      if (recentResultTimer.current) clearTimeout(recentResultTimer.current);
      if (recentResultFadeTimer.current) clearTimeout(recentResultFadeTimer.current);
    };
  }, []);

  return (
    <div className={`App${modalOpen ? " app--blurred" : ""}`}>
      <Header coinBalance={balance} />
      {recentResult && (
        <div style={{
          background: recentResult.type === 'win' ? '#1ed760' : '#e53935',
          color: '#181c23',
          fontWeight: 700,
          fontSize: 18,
          borderRadius: 8,
          padding: '14px 24px',
          margin: '18px auto 0 auto',
          maxWidth: 520,
          textAlign: 'center',
          boxShadow: '0 2px 12px 0 rgba(0,0,0,0.10)',
          letterSpacing: 1,
          opacity: recentResultFading ? 0 : 1,
          transition: 'opacity 0.8s',
        }}>
          {recentResult.type === 'win' ? (
            <>🎉 You won {recentResult.amount}c (profit: +{recentResult.profit}c) on <b>{recentResult.fightTitle}</b>! Winner: {recentResult.winner}</>
          ) : (
            <>💔 You lost your bet on <b>{recentResult.fightTitle}</b>. Winner: {recentResult.winner}</>
          )}
        </div>
      )}
      <div style={{ marginTop: 32 }}>
        
        {fights
          .sort((a, b) => {
            // Sort order: live first, then upcoming, then ended
            const statusOrder = { live: 0, upcoming: 1, ended: 2 };
            return statusOrder[a.status] - statusOrder[b.status];
          })
          .map((fight, idx) => (
          <FightCard
            key={`${fight.title}-${fight.status}`}
            {...fight}
            odds1={fight.odds1}
            odds2={fight.odds2}
            timeLeft={fight.status === 'upcoming' ? formatCountdown(fight.timeLeft) : fight.timeLeft}
            onBetClick={(fighter1, fighter2) => handleBetClick(fighter1, fighter2, fight)}
            yourBet={bets.find(b => b.fightTitle === fight.title)}
            isFinished={fight.status === 'ended'}
          />
        ))}
      </div>
      <BetModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        fight={selectedFight}
        balance={balance}
        onPlaceBet={handlePlaceBet}
      />
    </div>
  );
}

export default App;
