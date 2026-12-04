import { PublicPage, siteMetadata } from "../site";
const route = {lang:"en", path:"/faq"} as const;
export const metadata = siteMetadata(route);
export default function Page() { return <PublicPage {...route}/>; }
