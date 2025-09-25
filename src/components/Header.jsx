// src/components/Header.jsx
import React from "react";
import { Link } from "react-router-dom";

export default function Header() {
  return (
    <header
      className="header-container"
      style={{
        padding: 24,
        background: "#f8f8f8ff",
        color: "#0b63c6",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        borderBottom: "1px solid #ddd",
        flexWrap: "wrap",
      }}
    >
      <img
        src="/logo.svg"
        alt="iEduPDF Logo"
        className="header-logo"
        style={{ height: 40, flexShrink: 0 }}
      />

      <div className="header-text" style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ margin: 0 }}>
          iEduPDF — Free Online PDF Tools for Students & Teachers
        </h3>
        <p style={{ margin: 0, fontSize: "14px" }}>
          Convert, merge, split, and compress PDFs online — free, secure, and no
          installation required.
        </p>
      </div>

      {/* ✅ Optional nav links */}
      <nav style={{ marginLeft: "auto" }}>
        <Link to="/" style={{ marginRight: 12, color: "#0b63c6" }}>
          Home
        </Link>
        <Link to="/about" style={{ marginRight: 12, color: "#0b63c6" }}>
          About
        </Link>
        <Link to="/terms" style={{ marginRight: 12, color: "#0b63c6" }}>
          Terms
        </Link>
        <Link to="/contact" style={{ color: "#0b63c6" }}>
          Contact
        </Link>
      </nav>
    </header>
  );
}
