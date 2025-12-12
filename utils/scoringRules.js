// utils/scoring-rules.js
module.exports = {
  RULES: {
    late: [
      { maxMin: 5, penalty: 0 },
      { maxMin: 15, penalty: -1 },
      { maxMin: 30, penalty: -2 },
      { maxMin: Infinity, penalty: -5 }
    ],
    earlyLeave: [
      { maxMin: 10, penalty: -1 },
      { maxMin: 30, penalty: -2 },
      { maxMin: Infinity, penalty: -5 }
    ],
    absence: -10,
    pauseTolerance: {
      morning: { expectedMin: 15, tolMin: 5 },
      afternoon: { expectedMin: 15, tolMin: 5 }
    },
    pausePenalty: [
      { maxOverMin: 10, penalty: -1 },
      { maxOverMin: 30, penalty: -2 },
      { maxOverMin: Infinity, penalty: -3 }
    ],
    maxAcceptablePauseMin: 180
  }
};
