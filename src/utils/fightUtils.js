import fighters from "../fighters";

// Helper to get N unique random elements from an array
function getRandomUniquePairs(arr, numPairs) {
  const used = new Set();
  const pairs = [];
  while (pairs.length < numPairs && used.size < arr.length) {
    let idx1, idx2;
    do {
      idx1 = Math.floor(Math.random() * arr.length);
    } while (used.has(idx1));
    used.add(idx1);
    do {
      idx2 = Math.floor(Math.random() * arr.length);
    } while (idx2 === idx1 || used.has(idx2));
    used.add(idx2);
    pairs.push([arr[idx1], arr[idx2]]);
  }
  return pairs;
}

// Assigns random probabilities, normalizes to 0.95 (house margin), and computes decimal odds
function assignProbabilitiesAndOdds(pair) {
  // Random base probabilities
  let p1 = Math.random() * 0.5 + 0.25; // 0.25 - 0.75
  let p2 = 1 - p1;
  // Normalize to 0.95 (house margin)
  const total = p1 + p2;
  p1 = (p1 / total) * 0.95;
  p2 = (p2 / total) * 0.95;
  // Decimal odds
  const odds1 = +(1 / p1).toFixed(2);
  const odds2 = +(1 / p2).toFixed(2);
  return [
    { ...pair[0], probability: +(p1 * 100).toFixed(1), odds: odds1 },
    { ...pair[1], probability: +(p2 * 100).toFixed(1), odds: odds2 },
  ];
}

// Generate N fights (pairs of fighters with odds)
export function generateFights(numFights = 3) {
  const pairs = getRandomUniquePairs(fighters, numFights);
  return pairs.map(assignProbabilitiesAndOdds);
}

export { assignProbabilitiesAndOdds }; 