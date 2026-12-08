// Redeploy after changing these game settings.
export const INQUEST = Object.freeze({
  enabled: true,
  requiredSummoners: 3, // Set to 3 for community rounds.
  summonFee: 100,
  summonWindowMinutes: 10,
  roundMinutes: 10,
  cooldownMinutes: 5, // From win or expiry until the next signature. Use 0 to disable.
  questionsPerViewer: 5,
  answersPerViewer: 2,
});
