import type { Metadata, Viewport } from "next";
import { StoreProvider } from "@/components/Store";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ClearPath PA: prior authorization copilot", template: "%s | ClearPath PA" },
  description: "Know what is missing before the payer does. A Synthetic demo for US orthopedic and spine clinics.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#123C3A" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><StoreProvider><Shell>{children}</Shell></StoreProvider></body></html>;
}
