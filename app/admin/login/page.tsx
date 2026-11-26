import { redirect } from "next/navigation";

export default async function AdminLoginRedirect({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const params = await searchParams;
  const target = params.redirectTo
    ? `/login?audience=admin&redirectTo=${encodeURIComponent(params.redirectTo)}`
    : "/login?audience=admin";
  redirect(target);
}
