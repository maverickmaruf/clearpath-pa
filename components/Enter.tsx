"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Role } from "@/lib/types";
import { useStore } from "./Store";
import { Button, Page } from "./ui";
/** One-click demo entry: sets the role, then opens the first screen. No identity proof. */
export function Enter({ role, to, title }: { role: Role; to: string; title: string }) {
  const { ready, update, log } = useStore(), router = useRouter(), done = useRef(false);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    update((s) => ({ ...s, role }));
    log({ action: "enter_demo", new_value: role });
    router.replace(to);
  }, [ready, role, to, update, log, router]);
  return <Page title={title} lead="All records are Synthetic. No login is needed."><Button href={to}>Open it now</Button></Page>;
}
