import { PublicPage, siteMetadata } from "../site";
const route = {lang:"en", path:"/about"} as const;
export const metadata = siteMetadata(route);
export default function Page() { return <PublicPage {...route}/>; }
