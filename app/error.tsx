"use client";
import { Button, Page } from "@/components/ui";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <Page title="This screen could not load" lead="Your demo data is still in this browser. Try again, or reset it from the Admin page."><Button kind="primary" onClick={reset}>Retry</Button></Page>; }
