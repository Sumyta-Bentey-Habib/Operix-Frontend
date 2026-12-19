import type { Metadata } from "next";
import { RequestPortalAccessPage } from "@/features/auth/components/RequestPortalAccessPage/RequestPortalAccessPage";

export const metadata: Metadata = {
  title: "Request Portal Access - Operix",
  description: "Request access to the Operix Operations Portal for administrator review.",
};

export default function RequestPortalAccessRoute() {
  return <RequestPortalAccessPage />;
}
