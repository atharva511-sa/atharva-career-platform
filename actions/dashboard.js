"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export const generateAIInsights = async (industry) => {
  const prompt = `Provide ${industry} industry insights in JSON:
{
  "salaryRanges": [],
  "growthRate": 15,
  "demandLevel": "High",
  "topSkills": ["JavaScript", "Python", "React"],
  "marketOutlook": "Positive",
  "keyTrends": ["AI", "Cloud"],
  "recommendedSkills": ["Docker", "Kubernetes"]
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const cleaned = text.replace(/```(?:json)?\n?/g, "").trim();
    return JSON.parse(cleaned);
  } catch (error) {
    console.error("AI failed:", error);

    return {
      salaryRanges: [],
      growthRate: 12,
      demandLevel: "High",
      topSkills: ["JavaScript", "Python", "React"],
      marketOutlook: "Positive",
      keyTrends: ["AI", "Cloud"],
      recommendedSkills: ["Docker", "Kubernetes"],
    };
  }
};

export async function getIndustryInsights() {
  const { userId } = await auth();
  if (!userId) return null;

  try {
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user || !user.industry) return null;

    let insight = await db.industryInsight.findUnique({
      where: { industry: user.industry },
    });

    if (!insight) {
      let data;

      try {
        const aiPromise = generateAIInsights(user.industry);
        const timeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("timeout")), 10000)
        );

        data = await Promise.race([aiPromise, timeout]);
      } catch {
        data = {
          salaryRanges: [],
          growthRate: 12,
          demandLevel: "High",
          topSkills: ["JavaScript", "Python", "React"],
          marketOutlook: "Positive",
          keyTrends: ["AI", "Cloud"],
          recommendedSkills: ["Docker", "Kubernetes"],
        };
      }

      insight = await db.industryInsight.create({
        data: {
          industry: user.industry,
          salaryRanges: data.salaryRanges || [],
          growthRate: data.growthRate || 10,
          demandLevel: data.demandLevel || "Medium",

          // ✅ STORE AS STRING (SAFE)
          topSkills: (data.topSkills || []).join(", "),
          marketOutlook: data.marketOutlook || "Stable",
          keyTrends: (data.keyTrends || []).join(", "),
          recommendedSkills: (data.recommendedSkills || []).join(", "),

          nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });
    }

    return insight;
  } catch (error) {
    console.error("ERROR:", error);
    return null;
  }
}

export async function getGlobalInsights() {
  const insights = await db.industryInsight.findMany();

  if (!insights.length) {
    return {
      salaryRanges: [],
      growthRate: 0,
      demandLevel: "Medium",
      topSkills: [],
      marketOutlook: "Neutral",
      keyTrends: [],
      recommendedSkills: [],
      lastUpdated: new Date(),
      nextUpdate: new Date(),
    };
  }

  return insights[0];
}

export async function getGlobalTechStacks() {
  return [
    {
      name: "React + Node + AWS",
      items: ["React", "Node.js", "AWS"],
      description: "Full stack web apps",
    },
    {
      name: "Python + Django",
      items: ["Python", "Django"],
      description: "Backend development",
    },
  ];
}