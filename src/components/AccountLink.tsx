import Link from "next/link";
import { useSession } from "@/hooks/useSession";

export default function AccountLink() {
  const session = useSession();
  return (
    <Link href={session ? "/portal" : "/login"} className="whitespace-nowrap px-2 py-2 font-medium text-slate-600 transition-colors hover:text-blue-600">
      {session ? "My portal" : "Sign in"}
    </Link>
  );
}
