import React from 'react';
import { X, Smartphone, Download } from 'lucide-react';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  canInstallPwa,
  onInstallPwa,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-[#ebebeb] shadow-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#0070f3]" />
            <h3 className="text-base font-semibold text-[#171717]">
              Add to Home Screen
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[#888888] hover:text-[#171717] hover:bg-[#f5f5f5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#4d4d4d]">
          Install TaskFlow on your phone so it opens full-screen like a native app.
        </p>

        {canInstallPwa && onInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0070f3] text-white text-xs font-medium hover:bg-[#0761d1] transition-colors"
          >
            <Download className="w-4 h-4" />
            Install App Now
          </button>
        )}

        <div className="p-3.5 rounded-xl bg-[#fafafa] border border-[#ebebeb] space-y-2">
          <ul className="text-xs text-[#4d4d4d] space-y-1.5 list-disc pl-4">
            <li>
              <strong>Android (Chrome):</strong> Tap the <strong>⋮</strong> menu →{' '}
              <strong>Add to Home screen</strong> (or <strong>Install app</strong>).
            </li>
            <li>
              <strong>iPhone (Safari):</strong> Tap the <strong>Share</strong> icon →{' '}
              <strong>Add to Home Screen</strong>.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
