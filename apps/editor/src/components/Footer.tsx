import { Syne } from "next/font/google";

const syne = Syne({ subsets: ["latin"], weight: ["600", "800"] });

export default function Footer() {
  return (
    <footer className={`${syne.className} credits`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/made-by-sterradev.webp" alt="Made by Sterradev" width={640} height={245} className="credits-logo" />
      <p className="credits-by">
        feito por{" "}
        <a href="https://www.linkedin.com/in/escobarpython" target="_blank" rel="noopener" className="credits-link">
          @escobarpython
        </a>
      </p>
      <a
        href="https://www.linkedin.com/in/escobarpython"
        target="_blank"
        rel="noopener"
        className="hire"
        aria-label="Me contrate: LinkedIn @escobarpython"
      >
        <span className="hire-arrows" aria-hidden="true">
          <span style={{ color: "#c084fc" }}>➜</span>
          <span style={{ color: "#f472b6" }}>➜</span>
          <span style={{ color: "#facc15" }}>➜</span>
        </span>
        <span className="hire-text">!! hire me !!</span>
        <span className="hire-arrows hire-arrows-back" aria-hidden="true">
          <span style={{ color: "#facc15" }}>➜</span>
          <span style={{ color: "#f472b6" }}>➜</span>
          <span style={{ color: "#c084fc" }}>➜</span>
        </span>
      </a>
      <p className="credits-handle">linkedin.com/in/escobarpython</p>
    </footer>
  );
}
