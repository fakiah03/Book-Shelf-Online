import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth as useClerkAuth, useUser } from "@clerk/react";

export function useAppAuth() {
  const { isLoaded: isClerkLoaded, isSignedIn: isClerkSignedIn, signOut } = useClerkAuth();
  const { user } = useUser();
  const { data: me, isLoading: isMeLoading } = useGetMe({
    query: {
      enabled: isClerkLoaded && isClerkSignedIn,
      queryKey: getGetMeQueryKey(),
      retry: false,
    },
  });

  const queryClient = useQueryClient();

  const handleSignOut = async () => {
    await signOut();
    queryClient.clear();
  };

  const isLoading = !isClerkLoaded || (isClerkSignedIn && isMeLoading);

  return {
    isLoading,
    isSignedIn: isClerkSignedIn && !!me?.signedIn,
    user,
    role: me?.role || "customer",
    signOut: handleSignOut,
  };
}
