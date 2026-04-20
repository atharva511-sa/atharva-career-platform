"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

/* ✅ HELPER: ALWAYS SAFE ARRAY */
const parseSkills = (skills) => {
  if (!skills) return [];
  if (Array.isArray(skills)) return skills;
  if (typeof skills === "string") {
    return skills.split(",").map((s) => s.trim());
  }
  return [];
};

function getGeminiModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to environment variables."
    );
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
}

export async function generateQuiz() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: {
      industry: true,
      skills: true,
    },
  });

  if (!user) throw new Error("User not found");

  /* ✅ FIXED SKILLS */
  const skillsArray = parseSkills(user.skills);
  const skillsText = skillsArray.join(", ");

  const prompt = `
Generate 10 technical interview questions for a ${user.industry} professional${
    skillsArray.length ? ` with skills in ${skillsText}` : ""
  }.

Each question must:
- Have 4 options
- Have 1 correctAnswer (must match one option exactly)
- Include explanation

Return ONLY JSON:

{
  "questions": [
    {
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "string",
      "explanation": "string"
    }
  ]
}
`;

  try {
    const model = getGeminiModel();
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    const cleaned = text.replace(/```(?:json)?\n?/g, "").trim();
    const parsed = JSON.parse(cleaned);

    return parsed.questions || [];
  } catch (error) {
    console.error("AI quiz failed → using fallback", error);

    /* ✅ SAFE FALLBACK */
    return Array.from({ length: 10 }).map((_, i) => ({
      question: `Sample question ${i + 1}: What does HTTP stand for?`,
      options: [
        "HyperText Transfer Protocol",
        "High Task Transfer Process",
        "Hyperlink Text Transmission",
        "Host Transfer Text Protocol",
      ],
      correctAnswer: "HyperText Transfer Protocol",
      explanation:
        "HTTP stands for HyperText Transfer Protocol, used for web communication.",
    }));
  }
}

export async function saveQuizResult(questions, answers, score) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  const questionResults = questions.map((q, index) => ({
    question: q.question,
    answer: q.correctAnswer,
    userAnswer: answers[index],
    isCorrect: q.correctAnswer === answers[index],
    explanation: q.explanation,
  }));

  const wrongAnswers = questionResults.filter((q) => !q.isCorrect);

  let improvementTip = null;

  if (wrongAnswers.length > 0) {
    const wrongText = wrongAnswers
      .map(
        (q) =>
          `Q: ${q.question}\nCorrect: ${q.answer}\nUser: ${q.userAnswer}`
      )
      .join("\n\n");

    const prompt = `
User made mistakes in ${user.industry} interview.

${wrongText}

Give short improvement advice (max 4 sentences).
`;

    try {
      const model = getGeminiModel();
      const res = await model.generateContent(prompt);
      improvementTip = res.response.text().trim();
    } catch (err) {
      console.error("Tip generation failed", err);
    }
  }

  return await db.assessment.create({
    data: {
      userId: user.id,
      quizScore: score,
      questions: questionResults,
      category: "Technical",
      improvementTip,
    },
  });
}

export async function explainQuestion(question, correctAnswer) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: { industry: true },
  });

  const prompt = `
Explain why this is correct in ${user.industry} context:

Q: ${question}
Answer: ${correctAnswer}

Keep it short.
`;

  const model = getGeminiModel();
  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

export async function getAssessments() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  return await db.assessment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
}