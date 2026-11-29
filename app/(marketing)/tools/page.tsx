import { PublicPage, siteMetadata } from "../site";
const route = { lang:"en", path:"/tools" } as const;
export const metadata = siteMetadata(route);
export default function ToolsPage() { return <PublicPage {...route}/>; }
