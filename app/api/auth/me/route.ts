import { getSession } from "@/lib/auth";
import { jsonOk } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session.isLoggedIn || !session.adminId) {
    return jsonOk({ isLoggedIn: false });
  }

  return jsonOk({
    isLoggedIn: true,
    id: session.adminId,
    username: session.username,
  });
}
