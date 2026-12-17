import type { Metadata } from "next";
import Nav from "@/components/Nav";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Sign in | Sonora" };

export default function LoginPage() {
  return (
    <main className="shell">
      <Nav />
      <LoginForm />
    </main>
  );
}
