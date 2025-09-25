// src/pages/About.jsx
import React from "react";
import { Link } from "react-router-dom";

export default function About() {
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
      <h2 style={{ color: "#0b63c6" }}>About iEduPDF</h2>

      <p>
        iEduPDF — Free Online PDF Tools for Students & Teachers. Our platform
        allows you to convert, merge, split, and compress PDFs online — free,
        secure, and no installation required.
      </p>

      <p>
        Our mission is to make PDF tasks simple and accessible for everyone.
        Whether you’re a student preparing assignments, a teacher managing
        documents, or just someone who works with PDFs daily, iEduPDF helps you
        complete tasks quickly without barriers.
      </p>

      <p>
        We are committed to providing free tools without hidden costs. Your
        support helps us maintain and improve the platform.
      </p>

      <p style={{ marginTop: 24 }}>
        ❤️ Supporting iEduPDF helps us maintain and improve the platform: <br />
        🖥️ Website hosting and maintenance <br />
        🛠️ Developing new tools and improving existing ones <br />
        💌 Donate via PayPal:{" "}
        <a
          href="https://www.paypal.com/donate/?business=minhtamdesign@gmail.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{ textDecoration: "underline", color: "#0b63c6" }}
        >
          minhtamdesign@gmail.com
        </a>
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
