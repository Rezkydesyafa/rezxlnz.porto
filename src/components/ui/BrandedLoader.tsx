/**
 * Branded full-area loading indicator.
 *
 * Matches the portfolio's minimalist, mono-typography, dark-friendly theme:
 * a breathing monogram, a terminal-style status line with a blinking caret,
 * and a sweeping progress bar. Pure CSS animations (keyframes in globals.css),
 * so it works as a server-rendered loading.tsx with no JS.
 */
export default function BrandedLoader({
  label = 'Loading',
  fullScreen = false,
}: {
  label?: string;
  fullScreen?: boolean;
}) {
  return (
    <div
      className={`flex w-full flex-col items-center justify-center gap-6 ${
        fullScreen ? 'min-h-screen' : 'min-h-[60vh]'
      }`}
    >
      {/* Monogram */}
      <div className='relative flex items-center justify-center'>
        <div className='animate-mono-pulse flex h-14 w-14 items-center justify-center rounded-xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-[#111]/60 backdrop-blur'>
          <span className='font-mono text-lg font-bold tracking-tight text-gray-900 dark:text-gray-100'>
            R
          </span>
        </div>
        {/* orbiting accent dot */}
        <span className='absolute -right-1 -top-1 flex h-2.5 w-2.5'>
          <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-70' />
          <span className='relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500' />
        </span>
      </div>

      {/* Terminal-style status line */}
      <div className='flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-gray-400 dark:text-gray-500'>
        <span className='text-gray-300 dark:text-gray-600'>&gt;</span>
        <span>{label}</span>
        <span className='animate-caret-blink text-gray-900 dark:text-gray-100'>
          _
        </span>
      </div>

      {/* Sweeping progress bar */}
      <div className='relative h-[2px] w-40 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800/80'>
        <div className='animate-loader-sweep absolute inset-y-0 left-0 w-1/4 rounded-full bg-gray-900 dark:bg-gray-100' />
      </div>
    </div>
  );
}
