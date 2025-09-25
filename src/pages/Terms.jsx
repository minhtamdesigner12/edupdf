import React from "react";
import { Link } from "react-router-dom";

export default function Terms() {
  return (
    <div
      style={{
        padding: 24,
        maxWidth: 800,
        margin: "0 auto",
        lineHeight: 1.6,
        textAlign: "center",
      }}
    >
      <h2 style={{ color: "#0b63c6" }}>Terms and Conditions</h2>

      <p>
        iEduPDF provides free online tools for converting, merging, splitting,
        and compressing PDFs. By using our platform, you agree to use the tools
        responsibly and comply with copyright and intellectual property laws.
      </p>

      <p>
        iEduPDF is not affiliated with any third-party platforms. All
        trademarks, logos, and copyrights belong to their respective owners.
      </p>

      <p>
        We aim to offer safe, secure, and easy-to-use tools without hidden
        costs. Use our services at your own risk, and ensure your content
        complies with applicable laws.
      </p>

      <div style={{ marginTop: 24 }}>
        <Link
          to="/"
          style={{
            textDecoration: "none",
            background: "rgb(11, 99, 198)",
            color: "#fff",
            padding: "8px 16px",
            borderRadius: 4,
          }}
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
