import WordLoader from '@/components/ui/word-loader';

const pageLoadingWords = [
  'loading',
  'please wait',
  'preparing page',
  'almost there',
  'one moment',
];

export default function BrandedLoader({
  label = 'Loading portfolio',
  fullScreen = false,
  words = pageLoadingWords,
}: {
  label?: string;
  fullScreen?: boolean;
  words?: string[];
}) {
  return (
    <div role='status' aria-label={label} className='w-full'>
      <WordLoader
        words={words}
        className={fullScreen ? 'min-h-screen' : 'min-h-[60vh]'}
      />
    </div>
  );
}
