//src/components/FileUploader.jsx

import React from 'react';

export default function FileUploader({ onFilesAdded }) {
  const ref = React.useRef();

  const handle = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) onFilesAdded(files);
    e.target.value = '';
  };

  return (
    <div style={{ background: '#fff', padding: 12, borderRadius: 8 }}>
      <label style={{ fontWeight: 600 }}>Upload PDFs</label>
      <input
        ref={ref}
        type="file"
        multiple
        accept=".pdf,image/*"
        onChange={handle}
        style={{ display: 'block', marginTop: 8 }}
      />
      <p style={{ color: '#555', fontSize: 13 }}>
        You can upload multiple files. Select one in the list to preview.
      </p>
    </div>
  );
}
