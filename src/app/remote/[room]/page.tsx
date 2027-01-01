import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PhoneRemote } from "@/components/phone-remote";
import { ROOM } from "@/remote/link";

export const metadata: Metadata = { title: "Phone remote", robots: { index: false, follow: false } };

export default async function RemotePage({ params }: { params: Promise<{ room: string }> }) {
  const { room } = await params;
  if (!ROOM.test(room)) notFound();
  return <PhoneRemote room={room} />;
}
