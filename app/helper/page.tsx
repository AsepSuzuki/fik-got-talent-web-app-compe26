import type { Metadata } from "next";
import { HelperScreen } from "@/components/screens/helper-screen";

export const metadata: Metadata = {
  title: "AI helper",
};

export default function HelperPage() {
  return <HelperScreen />;
}
