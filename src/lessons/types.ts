export type SceneType =
  | "concept"
  | "code"
  | "diagram"
  | "flow"
  | "graph"
  | "comparison";

export interface LessonScene {
  id: string;
  title: string;
  type: SceneType;
  explanation: string;
  narration: string;
  durationInFrames: number;
  visualData: Record<string, unknown>;
}

export interface UniversalLesson {
  id: string;
  topic: string;
  subject: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  introduction: string;
  scenes: LessonScene[];
  summary: string;
  practiceQuestions: {
    question: string;
    answer: string;
  }[];
}
