import { NextResponse } from "next/server";
import { getSession, getGuestId } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export async function GET() {
  await ensureSeeded();
  const session = await getSession();
  const guestId = await getGuestId();
  return NextResponse.json({
    user: session,
    guestId,
  });
}
