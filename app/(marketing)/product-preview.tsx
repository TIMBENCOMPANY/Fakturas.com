import Image from "next/image";
import { ChartLineUp } from "@phosphor-icons/react/dist/ssr/ChartLineUp";
import { SquaresFour } from "@phosphor-icons/react/dist/ssr/SquaresFour";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { Users } from "@phosphor-icons/react/dist/ssr/Users";
import { Cube } from "@phosphor-icons/react/dist/ssr/Cube";
import { GearSix } from "@phosphor-icons/react/dist/ssr/GearSix";
import { DotsThree } from "@phosphor-icons/react/dist/ssr/DotsThree";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";

export default function ProductPreview() {
  return (
    <figure
      className="mk-stage"
      aria-label="Example workspace with a revenue chart and invoice for 2,640 US dollars"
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
          <small>WORKSPACE PREVIEW</small>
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
            <div className="mk-eyebrow">WORKSPACE / OVERVIEW</div>
            <h3>Revenue overview</h3>
            <div className="mk-chart">
              <div className="mk-chartlabel">
                <span>Total received</span>
                <ChartLineUp size={16} />
              </div>
              <strong>
                $8,420<span>.00</span>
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
                <span>JAN</span>
                <span>MAR</span>
                <span>MAY</span>
              </div>
            </div>
            <div className="mk-recent">
              <span>Recent invoices</span>
              <DotsThree size={18} />
            </div>
            <div className="mk-dashrow">
              <i>N</i>
              <span>North Studio</span>
              <b>Paid</b>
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
          Invoice<span>.</span>
        </div>
        <div className="mk-invoiceno">INV–0024</div>
        <div className="mk-recipient">
          <small>BILL TO</small>
          <strong>North Studio</strong>
          <span>Design services</span>
        </div>
        <div className="mk-itemhead">
          <span>DESCRIPTION</span>
          <span>AMOUNT</span>
        </div>
        <div className="mk-item">
          <span>Brand strategy</span>
          <b>$1,200.00</b>
        </div>
        <div className="mk-item">
          <span>Design system</span>
          <b>$1,000.00</b>
        </div>
        <div className="mk-item">
          <span>VAT (20%)</span>
          <b>$440.00</b>
        </div>
        <div className="mk-total">
          <span>Total due</span>
          <strong>$2,640.00</strong>
        </div>
      </div>
      <figcaption>
        <CheckCircle size={13} /> Example workspace
      </figcaption>
    </figure>
  );
}
