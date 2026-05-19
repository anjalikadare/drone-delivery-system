// components/shared/Toast.js
import React from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';

const icons = {
  success: <CheckCircle size={14} />,
  error: <XCircle size={14} />,
  warning: <AlertTriangle size={14} />,
  info: <Info size={14} />,
};

export default function Toast({ msg, type = 'info' }) {
  return (
    <div className={`toast ${type}`}>
      {icons[type]}
      <span>{msg}</span>
    </div>
  );
}