import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  addVideoAdmin,
  deleteVideoAdmin,
  reorderVideosAdmin,
} from '../../lib/db';
import { formatReadableError } from '../../lib/firebase';
import { parseYouTubeUrl } from '../../utils/youtube';
import type { ManagedVideo } from '../../types';

interface AdminVideosProps {
  videos: ManagedVideo[];
  onChanged: () => Promise<void>;
}

export function AdminVideos({ videos, onChanged }: AdminVideosProps) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const parsedPreview = useMemo(() => parseYouTubeUrl(url), [url]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedPreview) {
      setFeedback({
        type: 'err',
        text: 'Please paste a valid YouTube link (watch, youtu.be, or Shorts).',
      });
      return;
    }
    if (title.trim().length < 2) {
      setFeedback({
        type: 'err',
        text: 'Please enter a video title (at least 2 characters).',
      });
      return;
    }
    if (videos.some((v) => v.youtubeId === parsedPreview.videoId)) {
      setFeedback({
        type: 'err',
        text: 'That YouTube video is already in your Latest Videos list.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const maxOrder = videos.reduce((max, item) => Math.max(max, item.order), -1);
      await addVideoAdmin({
        title: title.trim(),
        url: url.trim(),
        order: maxOrder + 1,
      });
      setTitle('');
      setUrl('');
      await onChanged();
      setFeedback({ type: 'ok', text: 'Video added to Latest Videos.' });
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= videos.length) return;
    const itemA = videos[index];
    const itemB = videos[targetIndex];
    setBusyId(itemA.id);
    setFeedback(null);
    try {
      const orderA = itemA.order === itemB.order ? index : itemA.order;
      const orderB = itemA.order === itemB.order ? targetIndex : itemB.order;
      await reorderVideosAdmin({ id: itemA.id, order: orderA }, { id: itemB.id, order: orderB });
      await onChanged();
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      await deleteVideoAdmin(id);
      setConfirmDeleteId(null);
      await onChanged();
      setFeedback({ type: 'ok', text: 'Video deleted.' });
    } catch (err) {
      setFeedback({ type: 'err', text: formatReadableError(err) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-surface border border-rule p-6 shadow-soft space-y-4"
      >
        <div>
          <h2 className="text-xl font-bold text-ink">Add YouTube video</h2>
          <p className="text-sm text-ink-muted">
            Paste any YouTube watch, youtu.be, or Shorts link along with a title. Videos load on tap for visitors.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="video-url" className="block text-sm font-semibold text-ink mb-1">
              YouTube URL
            </label>
            <input
              id="video-url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or /shorts/..."
              className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink"
            />
          </div>

          <div>
            <label htmlFor="video-title" className="block text-sm font-semibold text-ink mb-1">
              Video title
            </label>
            <input
              id="video-title"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Student Robotics Rover Demo"
              className="w-full min-h-[44px] px-3 rounded-lg border border-rule bg-background text-ink"
            />
          </div>
        </div>

        {url.trim() && (
          <div className="rounded-xl bg-tint border border-rule p-3 flex items-center gap-4">
            {parsedPreview ? (
              <>
                <img
                  src={parsedPreview.thumbnailUrl}
                  alt="YouTube thumbnail preview"
                  className="w-28 aspect-video rounded-lg object-cover shrink-0 bg-tint"
                />
                <div className="min-w-0 text-sm">
                  <p className="font-bold text-success-dark">
                    Valid YouTube {parsedPreview.isShort ? 'Short' : 'video'} detected
                  </p>
                  <p className="text-ink-muted truncate tabular-nums">
                    ID: {parsedPreview.videoId}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm font-semibold text-error">
                Could not recognise a YouTube video ID in that link. Use a watch, youtu.be, or Shorts URL.
              </p>
            )}
          </div>
        )}

        <button type="submit" disabled={saving} className="btn-primary min-h-[48px]">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Add video'}</span>
        </button>

        {feedback && (
          <p
            role="status"
            className={`flex items-center gap-2 text-sm font-semibold ${
              feedback.type === 'ok' ? 'text-success-dark' : 'text-error'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </p>
        )}
      </form>

      {videos.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-rule p-10 text-center text-ink-muted">
          No videos added yet. Paste a YouTube link and title above to populate Latest Videos.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((video, idx) => (
            <article
              key={video.id}
              className="rounded-2xl bg-surface border border-rule overflow-hidden shadow-soft flex flex-col"
            >
              <div className="relative aspect-video bg-tint overflow-hidden">
                <img
                  src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`}
                  alt={video.title}
                  className="w-full h-full object-cover"
                />
                {video.isShort && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-highlight text-ink text-xs font-bold shadow-soft">
                    Shorts
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-ink-muted tabular-nums">
                    #{idx + 1} · {video.isShort ? 'YouTube Short' : 'YouTube Video'}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-ink line-clamp-2">
                    {video.title}
                  </h3>
                  <a
                    href={video.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline break-all"
                  >
                    <span>{video.youtubeUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-rule">
                  <button
                    type="button"
                    aria-label={`Move ${video.title} up`}
                    disabled={idx === 0 || busyId === video.id}
                    onClick={() => handleMove(idx, -1)}
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink disabled:opacity-40 hover:bg-tint"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${video.title} down`}
                    disabled={idx === videos.length - 1 || busyId === video.id}
                    onClick={() => handleMove(idx, 1)}
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink disabled:opacity-40 hover:bg-tint"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {confirmDeleteId === video.id ? (
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        disabled={busyId === video.id}
                        onClick={() => handleDelete(video.id)}
                        className="min-h-[40px] px-3 rounded-lg bg-error text-white text-sm font-bold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-sm text-ink-muted"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete ${video.title}`}
                      onClick={() => setConfirmDeleteId(video.id)}
                      className="ml-auto inline-flex items-center justify-center h-10 w-10 rounded-lg border border-rule text-ink-muted hover:text-error hover:border-error"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
