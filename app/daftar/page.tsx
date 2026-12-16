import type { Metadata } from "next";
import { RegisterScreen } from "@/components/screens/register-screen";

export const metadata: Metadata = {
  title: "Daftar",
};

export default function RegisterPage() {
  return <RegisterScreen />;
}
