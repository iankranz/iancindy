import { redirect } from "next/navigation"

// Temporary: send visitors to the latest card until the 2026 card lives here.
export default function Home() {
  redirect("/2025")
}
