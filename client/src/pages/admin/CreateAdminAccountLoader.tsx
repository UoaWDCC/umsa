import type { LoaderFunctionArgs } from "react-router-dom";
export default async function createAdminAccountLoader({
  request,
}: LoaderFunctionArgs) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token) return { validToken: false };
  try {
    const response = await fetch(
      `/api/verify-invite/token?type=create-admin-account&token=${encodeURIComponent(token)}`,
    );
    return response.ok ? response.json() : { validToken: false };
  } catch {
    return { validToken: false };
  }
}
