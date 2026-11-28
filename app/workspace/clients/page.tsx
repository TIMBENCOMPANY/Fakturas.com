import Records, { type Query } from "../records";
export const metadata = { title: "Clients" };

export default async function Clients({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return <Records table="clients" params={await searchParams} />;
}
