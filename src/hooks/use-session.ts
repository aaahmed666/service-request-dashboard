import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { keys } from "@/lib/query-keys";
import { useLedger } from "@/components/app-providers";

export const useSession = () => useQuery({ queryKey: keys.session, queryFn: api.me, staleTime: Infinity });

export function useLogin() {
  const router = useRouter();
  const client = useQueryClient();
  const ledger = useLedger();
  return useMutation({
    mutationFn: api.login,
    onSuccess: (session) => {
      client.clear();
      ledger.clear();
      client.setQueryData(keys.session, session);
      router.replace("/");
    },
  });
}

export function useLogout() {
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      try {
        await api.logout();
      } catch (error) {
        // An expired session is already signed out. Any other failure must be shown.
        if (!(error instanceof ApiError && error.status === 401)) throw error;
      }
    },
    onSuccess: () => router.replace("/login"),
  });
}
