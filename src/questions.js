// Single source of truth for the check-in, used by the UI and by the AI prompt.
export const QUESTIONS = [
  "How often have you felt overwhelmed by your daily tasks this week?",
  "How difficult has it been to fall asleep or stay asleep?",
  "How often have you felt a sudden spike in anxiety or panic?",
  "How hard is it to concentrate on your work or studies?",
  "How often do you feel physically exhausted even after resting?",
  "How frequently are you skipping meals or forgetting to eat?",
  "How often do you feel isolated or disconnected from others?",
  "How difficult is it to find joy in your usual hobbies?",
  "How often do you experience tension headaches or muscle tightness?",
  "How frequently do you feel like you're just 'going through the motions'?",
];

export const OPTIONS = [
  { label: "Never", value: 0 },
  { label: "Sometimes", value: 1 },
  { label: "Often", value: 2 },
  { label: "Always", value: 3 },
];

export const MAX_SCORE = QUESTIONS.length * 3;
