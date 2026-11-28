import type { ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import "./marketing.css";

export const metadata: Metadata = {
  icons: {
    icon: {
      url: "/brand/fakturas-mark.png",
      type: "image/png",
      sizes: "128x128",
    },
  },
};

function Brand() {
  return (
    <Link className="mk-brand" href="/" aria-label="Fakturas home">
      <Image src="/brand/fakturas-mark.png" alt="" width={36} height={36} />
      <span>FAKTURAS</span>
    </Link>
  );
}

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mk">
      <a className="mk-skip" href="#content">
        Skip to content
      </a>
      <header className="mk-header">
        <div className="mk-wrap mk-nav">
          <Brand />
          <nav aria-label="Main navigation">
            <Link href="/#product">Product</Link>
            <Link href="/templates">Templates</Link>
            <Link href="/pricing">Pricing</Link>
          </nav>
          <div className="mk-account">
            <Link className="mk-login" href="/login">
              Log in
            </Link>
            <Link className="mk-btn mk-nav-btn" href="/login">
              Start free <ArrowUpRight size={15} weight="bold" />
            </Link>
          </div>
        </div>
      </header>
      <main id="content">{children}</main>
      <footer className="mk-footer">
        <div className="mk-wrap">
          <Brand />
          <span>Create. Send. Track. Get paid.</span>
          <nav aria-label="Footer navigation">
            <Link href="/generator">Invoice generator</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/templates">Templates</Link>
            <Link href="/pricing">Pricing</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
