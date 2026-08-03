import { useRef, useState } from 'react';
import { Image, X } from 'react-feather';
import type { StartLivestreamRequest } from '../../dto/livestreamDto';
import { BUTTON_THEMES, INPUT_THEMES, ERROR_THEMES } from '../../util/styles';

interface Props {
  onSubmit: (data: StartLivestreamRequest) => void;
  error: string;
  onCancel: () => void;
}

export function LivestreamForm({ onSubmit, error, onCancel }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [localError, setLocalError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const accepted = ['image/jpeg', 'image/png', 'image/webp'];
    if (!accepted.includes(file.type)) {
      setLocalError('Only JPG, PNG, or WebP images are accepted.');
      return;
    }
    setLocalError('');
    const objectUrl = URL.createObjectURL(file);
    setThumbnailPreview(objectUrl);
    setThumbnailFile(file);
  };
  
  const clearThumbnail = () => {
    setThumbnailPreview('');
    setThumbnailFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = () => {
    if (!title.trim()) {
      setLocalError('Livestream title is required.');
      return;
    }
    if (!description.trim()) {
      setLocalError('Description is required.');
      return;
    }
    setLocalError('');
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      thumbnail_file: thumbnailFile,
    });
  };

  const displayError = localError || error;

  return (
    <div className="w-3/5 flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-serif tracking-wide text-white">Start a livestream</h1>
        <p className="text-zinc-400 font-serif text-sm mt-1">
          Create a free live session for ESdemy students.
        </p>
      </div>

      <div className="rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-6 px-8 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <label className="font-serif text-white text-sm">
            Livestream title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Introduction to Machine Learning"
            className={INPUT_THEMES.text}
            maxLength={120}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="font-serif text-white text-sm">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell students what you will teach in this session."
            rows={4}
            className="font-serif border border-gray-500 rounded-md placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-3 w-full text-white bg-transparent focus:outline focus:outline-gray-500 transition-colors duration-300 ease-in-out resize-none"
            maxLength={500}
          />
          <span className="text-zinc-600 text-xs self-end">{description.length}/500</span>
        </div>

        <div className="flex flex-col gap-2">
          <label className="font-serif text-white text-sm">
            Thumbnail <span className="text-zinc-500 font-normal">(optional)</span>
          </label>
          <p className="text-zinc-500 text-xs font-serif">
            JPG, PNG, or WebP — recommended 1280 × 720 pixels.
          </p>

          {thumbnailPreview ? (
            <div className="relative w-full max-w-xs rounded-lg overflow-hidden border border-zinc-700">
              <img
                src={thumbnailPreview}
                alt="Thumbnail preview"
                className="w-full aspect-video object-cover"
              />
              <button
                onClick={clearThumbnail}
                className="absolute top-2 right-2 bg-black/70 rounded-full p-1 text-white hover:bg-black transition-colors duration-200"
                aria-label="Remove thumbnail"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-3 px-4 py-3 rounded-md border border-dashed border-zinc-600 text-zinc-400 hover:border-zinc-400 hover:text-zinc-200 transition-all duration-200 w-fit text-sm font-serif"
            >
              <Image size={16} />
              Upload thumbnail
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleThumbnailChange}
            className="hidden"
          />
        </div>

        <div className="rounded-md bg-zinc-900 border border-zinc-700 px-4 py-3">
          <p className="font-serif text-zinc-400 text-xs leading-relaxed">
            <span className="text-white font-semibold">Before you go live — </span>
            your browser will ask permission to use your camera and microphone when you start.
            This session is free for all ESdemy students.
          </p>
        </div>

        {displayError && <p className={ERROR_THEMES.text}>{displayError}</p>}

        <div className="flex gap-3">
          <button
            onClick={handleSubmit}
            className="px-6 py-2.5 rounded-md bg-[#c67c5e] text-white font-serif text-sm hover:bg-[#b36b4d] transition-colors duration-200 active:scale-95"
          >
            Start livestream
          </button>
          <button onClick={onCancel} className={`${BUTTON_THEMES.text} px-4`}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
