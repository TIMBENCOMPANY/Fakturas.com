import Image from "next/image";
import { ChartLineUp } from "@phosphor-icons/react/dist/ssr/ChartLineUp";
import { SquaresFour } from "@phosphor-icons/react/dist/ssr/SquaresFour";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { Users } from "@phosphor-icons/react/dist/ssr/Users";
import { Cube } from "@phosphor-icons/react/dist/ssr/Cube";
import { GearSix } from "@phosphor-icons/react/dist/ssr/GearSix";
import { DotsThree } from "@phosphor-icons/react/dist/ssr/DotsThree";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";

import type { PublicLanguage } from "@/lib/i18n/public-site";
import { copy } from "./copy";

export default function ProductPreview({lang}: {lang: PublicLanguage}) {
  const labels = copy[lang].sheet;
  const money = new Intl.NumberFormat(lang, {style:"currency",currency:"USD"});
  const months = new Intl.DateTimeFormat(lang,{month:"short",timeZone:"UTC"});
  return (
    <figure
      className="mk-stage"
      aria-label={labels[8]}
    >
      <div className="mk-orbits" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="mk-dashboard" aria-hidden="true">
        <div className="mk-windowbar">
          <span />
          <span />
          <span />
          <small>{labels[8]}</small>
        </div>
        <div className="mk-dashinner">
          <div className="mk-rail">
            <Image
              src="/brand/fakturas-mark.png"
              alt=""
              width={24}
              height={24}
            />
            <SquaresFour weight="duotone" />
            <FileText />
            <Users />
            <Cube />
            <GearSix />
          </div>
          <div className="mk-panel">
            <div className="mk-eyebrow">{labels[15]}</div>
            <h3>{labels[9]}</h3>
            <div className="mk-chart">
              <div className="mk-chartlabel">
                <span>{labels[10]}</span>
                <ChartLineUp size={16} />
              </div>
              <strong>
                {money.format(8420)}
              </strong>
              <svg
                viewBox="0 0 280 90"
                preserveAspectRatio="none"
                focusable="false"
              >
                <defs>
                  <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#f5bb48" stopOpacity=".4" />
                    <stop offset="1" stopColor="#f5bb48" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 68 C18 65 22 47 40 52 S64 66 82 50 S103 29 118 35 S143 51 160 36 S183 18 195 23 S217 43 239 23 S264 6 280 8 V90 H0Z"
                  fill="url(#chart-fill)"
                />
                <path
                  d="M0 68 C18 65 22 47 40 52 S64 66 82 50 S103 29 118 35 S143 51 160 36 S183 18 195 23 S217 43 239 23 S264 6 280 8"
                  fill="none"
                  stroke="#f5bb48"
                  strokeWidth="2.5"
                />
              </svg>
              <div className="mk-months">
                <span>{months.format(Date.UTC(2026,0,1))}</span>
                <span>{months.format(Date.UTC(2026,2,1))}</span>
                <span>{months.format(Date.UTC(2026,4,1))}</span>
              </div>
            </div>
            <div className="mk-recent">
              <span>{labels[11]}</span>
              <DotsThree size={18} />
            </div>
            <div className="mk-dashrow">
              <i>N</i>
              <span>North Studio</span>
              <b>{labels[12]}</b>
            </div>
          </div>
        </div>
      </div>
      <div className="mk-invoice" aria-hidden="true">
        <div className="mk-invoicebrand">
          <Image src="/brand/fakturas-mark.png" alt="" width={22} height={22} />
          <span>FAKTURAS</span>
        </div>
        <div className="mk-invoicetitle">
          {labels[0]}<span>.</span>
        </div>
        <div className="mk-invoiceno">INV–0024</div>
        <div className="mk-recipient">
          <small>{labels[1]}</small>
          <strong>North Studio</strong>
          <span>{labels[5]}</span>
        </div>
        <div className="mk-itemhead">
          <span>{labels[3]}</span>
          <span>{labels[4]}</span>
        </div>
        <div className="mk-item">
          <span>{labels[6]}</span>
          <b>{money.format(1200)}</b>
        </div>
        <div className="mk-item">
          <span>{labels[13]}</span>
          <b>{money.format(1000)}</b>
        </div>
        <div className="mk-item">
          <span>{labels[14]} (20%)</span>
          <b>{money.format(440)}</b>
        </div>
        <div className="mk-total">
          <span>{labels[7]}</span>
          <strong>{money.format(2640)}</strong>
        </div>
      </div>
      <figcaption>
        <CheckCircle size={13} /> {labels[8]}
      </figcaption>
    </figure>
  );
}
