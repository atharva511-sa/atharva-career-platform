"use server";

import { db } from "@/lib/prisma";
import { auth, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { generateAIInsights } from "./dashboard";

export async function updateUser(data) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  let user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) {
    const clerkUser = await currentUser();

    user = await db.user.create({
      data: {
        clerkUserId: userId,
        email: clerkUser.emailAddresses[0].emailAddress,
        name: `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`,
        imageUrl: clerkUser.imageUrl,
      },
    });
  }

  try {
    await db.$transaction(async (tx) => {
      let insight = await tx.industryInsight.findUnique({
        where: { industry: data.industry },
      });

      if (!insight) {
        let ai;

        try {
          ai = await generateAIInsights(data.industry);
        } catch {
          ai = null;
        }

        await tx.industryInsight.create({
          data: {
            industry: data.industry,
            salaryRanges: ai?.salaryRanges || [],
            growthRate: ai?.growthRate || 12,
            demandLevel: ai?.demandLevel || "High",

            topSkills: Array.isArray(ai?.topSkills)
              ? ai.topSkills.join(", ")
              : ai?.topSkills || "",

            marketOutlook: ai?.marketOutlook || "Positive",

            keyTrends: Array.isArray(ai?.keyTrends)
              ? ai.keyTrends.join(", ")
              : ai?.keyTrends || "",

            recommendedSkills: Array.isArray(ai?.recommendedSkills)
              ? ai.recommendedSkills.join(", ")
              : ai?.recommendedSkills || "",

            nextUpdate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        });
      }

      await tx.user.update({
        where: { clerkUserId: userId },
        data: {
          industry: data.industry,
          experience: Number(data.experience),
          bio: data.bio,
          skills: Array.isArray(data.skills)
            ? data.skills.join(", ")
            : data.skills,
        },
      });
    });

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error(error);
    throw new Error("Update failed");
  }
}

export async function getUserOnboardingStatus() {
  const { userId } = await auth();
  if (!userId) return { isOnboarded: false };

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: { industry: true },
  });

  return {
    isOnboarded: !!user?.industry,
  };
}