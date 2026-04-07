import { ExerciseConfig } from './types';

export const BREATHING_EXERCISES: Record<string, ExerciseConfig> = {
  box: {
    name: 'Box Breathing',
    description: 'Used by Navy SEALs to stay calm and focused under pressure.',
    inhale: 4,
    holdIn: 4,
    exhale: 4,
    holdOut: 4,
    color: 'bg-blue-500',
  },
  '478': {
    name: '4-7-8 Technique',
    description: 'A natural tranquilizer for the nervous system, great for sleep.',
    inhale: 4,
    holdIn: 7,
    exhale: 8,
    color: 'bg-purple-500',
  },
  calm: {
    name: 'Calm Breath',
    description: 'Simple rhythmic breathing to reduce anxiety.',
    inhale: 5,
    exhale: 5,
    color: 'bg-emerald-500',
  },
  focus: {
    name: 'Focus Boost',
    description: 'Energizing breath to sharpen your mind.',
    inhale: 3,
    exhale: 3,
    color: 'bg-orange-500',
  },
};
