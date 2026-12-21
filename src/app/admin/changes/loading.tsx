export default function AdminChangesLoading() {
  return (
    <div className='flex flex-col gap-4' aria-busy='true' aria-live='polite'>
      <h1 className='text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
        Review queue
      </h1>
      <p className='text-sm text-gray-600 dark:text-gray-400'>
        Loading change proposals...
      </p>
      <div className='h-48 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111]' />
    </div>
  );
}
