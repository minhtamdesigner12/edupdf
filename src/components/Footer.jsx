// src/components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer
      style={{
        padding: 24,
        background: "#f9f9f9",
        fontSize: "12px",
        color: "#555",
        textAlign: "center",
        borderTop: "1px solid #ddd", // ✅ top border
      }}
    >
     
      {/* ✅ Footer links */}
      <div style={{ marginBottom: 8 }}>
        <Link to="/" style={{ margin: "0 8px", textDecoration: "none", color: "#0b63c6" }}>Home</Link>
        <Link to="/about" style={{ margin: "0 8px", textDecoration: "none", color: "#0b63c6" }}>About</Link> {/* ✅ added About */}
        <Link to="/contact" style={{ margin: "0 8px", textDecoration: "none", color: "#0b63c6" }}>Contact</Link>
        <Link to="/terms" style={{ margin: "0 8px", textDecoration: "none", color: "#0b63c6" }}>Terms</Link>
        <a href="mailto:hi@iedupdf.com" style={{ margin: "0 8px", textDecoration: "none", color: "#0b63c6" }}>Email</a>
        </div>


      <div style={{ marginTop: 12 }}>
        EduPDF © 2025 — Free Online PDF Tools for Students & Teachers
      </div>
    </footer>
  );
}
