import type { Metadata } from "next";
import Link from "next/link";
import { HeadingLines } from "@/components/hero";
import { site } from "@/content/site";

export const metadata: Metadata = { title: site.notFound.title };

export default function NotFound() {
  const { lines, text, action } = site.notFound;
  return (
    <>
      <div className="poster" aria-hidden="true" />
      <header>
        {/* The story isn't here to show the wordmark, so it starts shown. */}
        <Link className="word" href="/" data-shown="">
          {site.name}
        </Link>
      </header>
      <main className="lost">
        <div className="hold">
          <div className="foot">
            <h1>
              <HeadingLines lines={lines} />
            </h1>
            <div>
              <p>{text}</p>
              <Link className="btn" href="/">
                {action}
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
