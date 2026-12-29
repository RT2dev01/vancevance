import { createFileRoute } from "@tanstack/react-router"
import { TenueApp } from "@/components/tenue/TenueApp"

export const Route = createFileRoute("/")({ component: Home })

function Home() {
  return <TenueApp />
}
