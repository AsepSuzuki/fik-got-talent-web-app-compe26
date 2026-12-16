import type { Metadata } from "next";
import { ChallengeListScreen } from "@/components/screens/challenge-list-screen";

export const metadata: Metadata = {
  title: "Soal hari ini",
};

export default function ChallengeListPage() {
  return <ChallengeListScreen />;
}
