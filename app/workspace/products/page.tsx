import Records, { type Query } from "../records";
export const metadata = { title: "Products and services" };

export default async function Products({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return <Records table="products" params={await searchParams} />;
}
