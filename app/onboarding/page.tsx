import type { Metadata } from "next";
import { OnboardingScreen } from "@/components/screens/onboarding-screen";

export const metadata: Metadata = {
  title: "Onboarding",
};

export default function OnboardingPage() {
  return <OnboardingScreen />;
}
