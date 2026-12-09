import { AuthForm } from "../../components/auth-form";

export default async function UnifiedLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; audience?: string }>;
}) {
  const params = await searchParams;
  const audience = params.audience === "admin" ? "admin" : "client";
  const defaultRedirect = audience === "admin" ? "/admin" : "/portal";

  return (
    <AuthForm
      mode="sign-in"
      audience={audience}
      redirectTo={params.redirectTo || defaultRedirect}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
    />
  );
}
