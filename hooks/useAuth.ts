"use client";

import { useEffect, useState } from "react";
import { onIdTokenChanged, User } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase/client";

export async function isAdmin(user: User): Promise<boolean> {
  const token = await user.getIdTokenResult();
  return token.claims.admin === true;
}

export function useAuth(requireAuth = true) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    let revision = 0;
    const unsubscribe = onIdTokenChanged(auth, async (candidate) => {
      const current = ++revision;
      setLoading(true);
      let permitted = false;
      try {
        permitted = !!candidate && await isAdmin(candidate);
      } catch {
        // Fail closed when authorization cannot be verified.
      }
      if (!active || current !== revision) return;
      setUser(permitted ? candidate : null);
      setLoading(false);
      if (requireAuth && !permitted) router.replace("/admin/login");
    });
    return () => { active = false; unsubscribe(); };
  }, [requireAuth, router]);

  return { user, loading };
}
