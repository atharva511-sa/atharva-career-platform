import { db } from "@/lib/prisma";

export async function POST(req) {
  const body = await req.json();

  const saved = await db.assessment.create({
    data: {
      userId: "demo-user",
      quizScore: 10,
      questions: {},
      category: body.input,
    },
  });

  return Response.json(saved);

}