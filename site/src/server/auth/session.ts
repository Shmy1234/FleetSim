import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./index";
import { isAdminEmail, isGuestEmail } from "./guest";

export type Viewer = { id: string; name: string; email: string; guest: boolean; admin: boolean };

export async function currentViewer(): Promise<Viewer | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email } = session.user;
  return { id, name, email, guest: isGuestEmail(email), admin: isAdminEmail(email) };
}

export async function requireViewer(): Promise<Viewer> {
  const viewer = await currentViewer();
  if (!viewer) redirect("/sign-in");
  return viewer;
}

export class ReadOnlyError extends Error {
  constructor() {
    super("The guest workspace is read-only. Create an account to save your own copy.");
  }
}

export async function requireWriter(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (viewer.guest) throw new ReadOnlyError();
  return viewer;
}
