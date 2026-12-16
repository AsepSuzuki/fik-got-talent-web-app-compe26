import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChallengeDetailScreen } from "@/components/screens/challenge-detail-screen";
import { ChallengeLoadingScreen } from "@/components/screens/challenge-loading-screen";
import { CHALLENGES, getChallenge } from "@/lib/mock";

export function generateStaticParams() {
  return CHALLENGES.map((challenge) => ({ id: challenge.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const challenge = getChallenge(id);

  return { title: challenge ? challenge.title : "Soal" };
}

export default function ChallengeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ChallengeLoadingScreen />}>
      <ChallengeContent params={params} />
    </Suspense>
  );
}

async function ChallengeContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const challenge = getChallenge(id);

  if (!challenge) {
    notFound();
  }

  return <ChallengeDetailScreen challenge={challenge} />;
}
