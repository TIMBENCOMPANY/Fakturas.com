import { DocumentCollection, type DocumentFilters } from "../document-collection";
export default function Page({searchParams}: {searchParams:DocumentFilters}) {
  return <DocumentCollection collection="payments" searchParams={searchParams}/>;
}
