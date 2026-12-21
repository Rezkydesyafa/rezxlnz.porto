export default function AdminChangeDetailLoading() {
  return (
    <div className='mx-auto flex max-w-5xl flex-col gap-4' aria-busy='true' aria-live='polite'>
      <p className='text-sm text-gray-600 dark:text-gray-400'>
        Loading proposal preview...
      </p>
      <div className='h-64 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111]' />
    </div>
  );
}
