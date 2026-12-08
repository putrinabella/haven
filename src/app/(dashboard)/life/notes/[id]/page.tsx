import type { Metadata } from "next";
import { NoteScreen } from "@/features/life/components/NoteScreen";

// Waits for the session check in the dashboard layout, so navigation blocks by design.
export const instant = false;

export const metadata: Metadata = { title: "Note" };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <NoteScreen key={id} id={id} />;
}
