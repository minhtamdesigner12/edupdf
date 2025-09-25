import React from "react";
import { Link } from "react-router-dom";

export default function Contact() {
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
      <h2 style={{ color: "#0b63c6" }}>Contact iEduPDF</h2>
      <p>
        Have questions or feedback? We’d love to hear from you. Reach out to us
        via email:
      </p>
      <p>
        <a href="mailto:hi@iedupdf.com">hi@iedupdf.com</a>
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
