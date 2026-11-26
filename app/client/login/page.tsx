import { redirect } from "next/navigation";

export default async function ClientLoginRedirect({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const params = await searchParams;
  const target = params.redirectTo
    ? `/login?redirectTo=${encodeURIComponent(params.redirectTo)}`
    : "/login";
  redirect(target);
}
