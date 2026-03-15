export interface User {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  createdAt: string;
  totalQuizzesAttempted: number;
}

export interface Quiz {
  id: string;
  userId: string;
  topic: string;
  createdAt: string;
  sourceText: string;
  sourceImageUrl?: string;
}

export interface Question {
  id: string;
  quizId: string;
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface Result {
  id: string;
  userId: string;
  quizId: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  studentAnswers: Record<string, string>;
  createdAt: string;
  timeTaken: number;
}
