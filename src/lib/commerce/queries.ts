import { useQuery } from "@tanstack/react-query";
import { getStorePublic } from "./api";
export function useStorePublic() {
  return useQuery({
    queryKey: ["store-public"],
    queryFn: () => getStorePublic(),
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
