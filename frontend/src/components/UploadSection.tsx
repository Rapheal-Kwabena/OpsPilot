import React, { useState, useRef } from 'react';
import { workflowService } from '../services/api';
import { useWorkflowStore } from '../store/workflowStore';

interface UploadSectionProps {
  onSuccess: () => void;
}

const FILE_ICONS: Record<string, string> = {
  pdf:  '📄',
  txt:  '📝',
  jpg:  '🖼',
  jpeg: '🖼',
  png:  '🖼',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024)       return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadSection({ onSuccess }: UploadSectionProps) {
  const [dragActive,   setDragActive]   = useState(false);
  const [uploading,    setUploading]    = useState(false);
  const [progress,     setProgress]     = useState(0);
  const [textContent,  setTextContent]  = useState('');
  const [pendingFile,  setPendingFile]  = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addToast     = useWorkflowStore((s) => s.addToast);
  const addWorkflow  = useWorkflowStore((s) => s.addWorkflow);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) setPendingFile(files[0]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) setPendingFile(e.target.files[0]);
  };

  const simulateProgress = () => {
    setProgress(0);
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 18;
      if (p >= 95) { clearInterval(interval); setProgress(95); }
      else setProgress(Math.round(p));
    }, 150);
    return () => { clearInterval(interval); setProgress(100); };
  };

  const uploadFile = async (file: File) => {
    setUploading(true);
    const finish = simulateProgress();
    try {
      const workflow = await workflowService.uploadFile(file);
      finish();
      setPendingFile(null);
      addWorkflow(workflow);
      addToast('success', `"${file.name}" uploaded and queued for processing.`);
      onSuccess();
    } catch (err: any) {
      finish();
      addToast('error', err.response?.data?.detail || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleTextUpload = async () => {
    if (!textContent.trim()) {
      addToast('warning', 'Please enter some text content before processing.');
      return;
    }
    setUploading(true);
    const finish = simulateProgress();
    try {
      const workflow = await workflowService.uploadText(textContent);
      finish();
      setTextContent('');
      addWorkflow(workflow);
      addToast('success', 'Text content queued for AI processing.');
      onSuccess();
    } catch (err: any) {
      finish();
      addToast('error', err.response?.data?.detail || 'Processing failed. Please try again.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const ext = pendingFile?.name.split('.').pop()?.toLowerCase() ?? '';
  const fileIcon = FILE_ICONS[ext] ?? '📁';

  return (
    <div className="glass animate-slide-up" style={{ borderRadius: '16px', padding: '24px', animationDelay: '0.1s' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <div style={{
          width: 34, height: 34, borderRadius: '9px',
          background: 'linear-gradient(135deg, var(--accent-600), var(--violet-500))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.95rem', boxShadow: '0 4px 14px var(--accent-glow)',
        }}>
          📤
        </div>
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Upload Document</h2>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>
            PDF, TXT, JPG, PNG — up to 5 MB
          </p>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${dragActive ? 'var(--accent-500)' : 'rgba(99,102,241,0.25)'}`,
          borderRadius: '12px',
          padding: pendingFile ? '16px' : '28px 20px',
          textAlign: 'center',
          cursor: uploading ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s ease',
          background: dragActive ? 'rgba(99,102,241,0.07)' : 'rgba(99,102,241,0.02)',
          animation: dragActive ? 'borderPulse 1s ease infinite' : 'none',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          style={{ display: 'none' }}
          accept=".pdf,.txt,.jpg,.jpeg,.png"
          disabled={uploading}
          id="file-upload-input"
          aria-label="Choose file to upload"
        />

        {/* File preview */}
        {pendingFile ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: 44, height: 44, borderRadius: '10px', flexShrink: 0,
              background: 'rgba(99,102,241,0.12)',
              border: '1px solid rgba(99,102,241,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.3rem',
            }}>
              {fileIcon}
            </div>
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '220px' }}>
                {pendingFile.name}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {formatBytes(pendingFile.size)} • {ext.toUpperCase()}
              </div>
            </div>
            {!uploading && (
              <button
                onClick={(e) => { e.stopPropagation(); setPendingFile(null); }}
                aria-label="Remove selected file"
                style={{
                  background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)',
                  borderRadius: '6px', color: 'var(--status-failed)', padding: '4px 8px',
                  cursor: 'pointer', fontSize: '0.75rem', flexShrink: 0,
                }}
              >
                ✕ Remove
              </button>
            )}
            {!uploading && (
              <button
                onClick={(e) => { e.stopPropagation(); uploadFile(pendingFile); }}
                className="btn-accent"
                style={{ padding: '6px 16px', borderRadius: '8px', fontSize: '0.8rem', flexShrink: 0 }}
                aria-label="Upload selected file"
              >
                Upload →
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="animate-float" style={{ fontSize: '2rem', marginBottom: '10px' }}>☁</div>
            <p style={{ color: 'var(--accent-400)', fontWeight: 600, fontSize: '0.875rem' }}>
              {uploading ? 'Uploading…' : 'Click to browse or drag & drop'}
            </p>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              PDF, TXT, JPG, PNG up to 5 MB
            </p>
          </>
        )}

        {/* Upload progress bar */}
        {uploading && (
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3px', background: 'var(--surface-3)' }}>
            <div style={{
              height: '100%', width: `${progress}%`,
              background: 'linear-gradient(90deg, var(--accent-600), var(--violet-500))',
              transition: 'width 0.15s ease',
              borderRadius: '0 3px 3px 0',
            }} />
          </div>
        )}
      </div>

      {/* Divider */}
      <div style={{ position: 'relative', margin: '20px 0' }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center' }}>
          <div style={{ width: '100%', borderTop: '1px solid rgba(99,102,241,0.15)' }} />
        </div>
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
          <span style={{
            padding: '0 12px',
            background: 'var(--surface-2)',
            color: 'var(--text-muted)',
            fontSize: '0.75rem', fontWeight: 500,
          }}>
            or paste text
          </span>
        </div>
      </div>

      {/* Text area */}
      <div>
        <textarea
          id="text-upload-input"
          value={textContent}
          onChange={(e) => setTextContent(e.target.value)}
          placeholder="Paste an invoice, support ticket, report, or any text content to process with AI…"
          disabled={uploading}
          aria-label="Text content to process"
          style={{
            width: '100%', height: '110px',
            background: 'rgba(11,14,31,0.6)',
            border: '1px solid rgba(99,102,241,0.15)',
            borderRadius: '10px',
            color: 'var(--text-primary)',
            padding: '12px 14px',
            fontSize: '0.875rem',
            fontFamily: 'inherit',
            resize: 'none',
            outline: 'none',
            transition: 'border-color 0.2s, box-shadow 0.2s',
          }}
          onFocus={e => {
            e.currentTarget.style.borderColor = 'var(--accent-500)';
            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)';
          }}
          onBlur={e => {
            e.currentTarget.style.borderColor = 'rgba(99,102,241,0.15)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        />

        <button
          id="process-text-btn"
          onClick={handleTextUpload}
          disabled={uploading || !textContent.trim()}
          className="btn-accent"
          style={{
            width: '100%', marginTop: '10px',
            padding: '11px', borderRadius: '10px', fontSize: '0.9rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
          }}
        >
          {uploading ? (
            <><span className="spinner" style={{ width: 15, height: 15 }} /> Processing…</>
          ) : (
            '🤖 Process with AI'
          )}
        </button>
      </div>
    </div>
  );
}
