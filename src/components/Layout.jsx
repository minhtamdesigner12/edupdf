// src/components/Layout.jsx
import React from "react";
import { Outlet } from "react-router-dom";
import Footer from "./Footer";

export default function Layout() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh", // ✅ makes footer stay at bottom
      }}
    >
      {/* ✅ Header stays across all pages */}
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
            Convert, merge, split, and compress PDFs online — free, secure, and
            no installation required.
          </p>
        </div>
      </header>

      {/* ✅ Page content grows and pushes footer */}
      <main style={{ flex: 1, padding: 24 }}>
        <Outlet />
      </main>

      {/* ✅ Footer always at bottom */}
      <Footer />
    </div>
  );
}
