import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ChallengeDetailScreen } from "@/components/screens/challenge-detail-screen";
import { ChallengeLoadingScreen } from "@/components/screens/challenge-loading-screen";
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ChallengeLoadingScreen />}>
      <Content params={params} />
    </Suspense>
  );
}
async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) redirect("/soal");
  return <ChallengeDetailScreen key={id} id={id} />;
}
