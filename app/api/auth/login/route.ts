import bcrypt from "bcryptjs";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/db";

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const admin = await prisma.adminUser.findUnique({
      where: { username: body.username },
    });

    if (!admin) {
      return jsonError("Invalid username or password", 401);
    }

    const matched = await bcrypt.compare(body.password, admin.passwordHash);
    if (!matched) {
      return jsonError("Invalid username or password", 401);
    }

    const session = await getSession();
    session.isLoggedIn = true;
    session.adminId = admin.id;
    session.username = admin.username;
    await session.save();

    return jsonOk({
      id: admin.id,
      username: admin.username,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError("Invalid login payload", 400);
    }
    console.error("login failed", error);
    return jsonError("Login failed", 500);
  }
}
