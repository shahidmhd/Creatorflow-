"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CreatorWalletRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/creator");
  }, [router]);
  return null;
}
