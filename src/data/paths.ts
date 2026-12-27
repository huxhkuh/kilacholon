export type LearningPath = {
  id: string;
  question: string;
  topic: string;
  art: string;
  steps: string[];
};

export const learningPaths: LearningPath[] = [
  {
    id: "budget", topic: "תקציב משפחתי", question: "לאן הולך הכסף?", art: "calendar",
    steps: ["household-household-budget", "household-cash-calendar", "household-irregular-expenses", "keren-herum"],
  },
  {
    id: "saving", topic: "ריבית ותשואה", question: "איך חיסכון גדל עם הזמן?", art: "savings",
    steps: ["pikadon-bankai", "ribit-deribit", "tashua", "inflatzia"],
  },
  {
    id: "mortgage", topic: "קניית דירה", question: "ממה מורכבת משכנתה?", art: "mortgage",
    steps: ["household-mortgage", "household-mortgage-downpayment", "household-mortgage-mix", "household-loan-schedule"],
  },
  {
    id: "market", topic: "שוק ההון", question: "מה יש בתוך קרן סל?", art: "portfolio",
    steps: ["mania", "mehu-madad", "keren-sal", "pizur-sikunim"],
  },
  {
    id: "pension", topic: "חיסכון לפרישה", question: "מה רואים בדוח הפנסיה?", art: "retirement",
    steps: ["pension", "household-pension-contributions", "dmei-nihul", "household-pension-statement"],
  },
  {
    id: "research", topic: "קריאת נתונים", question: "איך יודעים מה גרם למה?", art: "microscope",
    steps: ["methods-sampling", "methods-correlation", "methods-causality", "methods-randomized-trial"],
  },
];

export function pathLink(path: LearningPath, index: number) {
  return "/entry/" + path.steps[index] + "?path=" + path.id;
}

export function activeStep(pathId: string | null, slug: string) {
  const path = learningPaths.find(item => item.id === pathId);
  if (!path) return;
  const index = path.steps.indexOf(slug);
  if (index !== -1) return { path, index };
}
