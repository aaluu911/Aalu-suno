import { UploadWorkspace } from '../components/UploadWorkspace';
import type { RouteView } from '../types/music';

interface UploadPageProps {
  onNavigate: (route: RouteView) => void;
}

export function UploadPage({ onNavigate }: UploadPageProps) {
  return (
    <div className="px-4 md:px-6 pt-3 pb-14 max-w-4xl space-y-6 sw-panel-enter">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold text-white tracking-tight">Upload Music</h1>
        <p className="text-sm text-[#B3B3B3] leading-relaxed">
          Import local audio files directly into your browser&apos;s IndexedDB storage. Edit titles, artists, genres, cover art, and lyrics before saving—no server or account required.
        </p>
      </div>

      <UploadWorkspace onComplete={() => onNavigate({ page: 'recent' })} />
    </div>
  );
}
