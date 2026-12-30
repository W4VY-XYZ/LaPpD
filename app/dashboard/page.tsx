import { auth } from "@clerk/nextjs/server";
import { DashboardHub } from "@/components/rooms/dashboard-hub";

export default async function DashboardPage() {
  await auth.protect();
  return <DashboardHub />;
}
