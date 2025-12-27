export const GOALS = {
  calories: 1800,
  waterOz: 100,
  steps: 10000,
  proteinG: 160,
};

export const estimateCaloriesBurnedFromSteps = (steps: number) =>
  Math.round(steps * 0.04);
