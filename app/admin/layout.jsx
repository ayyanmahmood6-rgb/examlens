import { redirect } from "next/navigation";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import AdminShell from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/admin");
  }
  if (!isAdminUser(user)) {
    redirect("/dashboard");
  }

  return <AdminShell adminUser={user}>{children}</AdminShell>;
}
