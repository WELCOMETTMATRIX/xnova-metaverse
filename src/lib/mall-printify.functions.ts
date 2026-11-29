import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { fetchCatalog } from "./mall-printify.server";

export const getCatalog = createServerFn({ method: "GET" }).handler(async () =>
  fetchCatalog(process.env["PRINTIFY_API_TOKEN"]),
);

export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: () => getCatalog(),
  staleTime: 5 * 60_000,
});
