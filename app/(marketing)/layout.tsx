import DocumentShell, {siteMetadata} from "../document-shell";
export const metadata = siteMetadata;
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <DocumentShell publicTools>{children}</DocumentShell>;
}
