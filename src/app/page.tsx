import type { Metadata } from "next";
import { PublicHomePage } from "@/features/home";

export const metadata: Metadata = {
  title: "Operix - Pharmaceutical Operations & Governance",
  description:
    "Operix brings tasks, teams, performance, reporting, and operational decisions into one pharmaceutical operations workspace.",
};

export default function HomePage() {
  return <PublicHomePage />;
}
