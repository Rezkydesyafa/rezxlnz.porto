'use client';

import Image from 'next/image';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { isOptimizableImage } from '@/lib/site-url';

interface ImageModalProps {
  src: string;
  alt: string;
}

export function ImageModal({ src, alt }: ImageModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const noOpt = !isOptimizableImage(src);

  return (
    <>
      <button
        type='button'
        className='relative h-full w-full cursor-zoom-in overflow-hidden rounded p-2'
        onClick={() => setIsOpen(true)}
        aria-label='Open image preview'
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes='(min-width: 1024px) 640px, 100vw'
          className='object-contain transition-transform duration-300 hover:scale-105'
          unoptimized={noOpt}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className='fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8'>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className='absolute inset-0 bg-black/80 backdrop-blur-sm cursor-zoom-out'
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className='relative w-full max-w-5xl max-h-[90vh] flex flex-col items-center justify-center z-10'
            >
              <button
                onClick={() => setIsOpen(false)}
                className='absolute -top-12 right-0 p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors backdrop-blur-md'
              >
                <X className='w-5 h-5' />
              </button>

              <div className='relative h-[85vh] w-full'>
                <Image
                  src={src}
                  alt={alt}
                  fill
                  sizes='100vw'
                  className='object-contain rounded-lg shadow-2xl ring-1 ring-white/10'
                  unoptimized={noOpt}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
