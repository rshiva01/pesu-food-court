import Image from 'next/image';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import type { Vendor } from '@/lib/types';
import { cn } from '@/lib/cn';

// Original vendor card: burgundy, round image, name. Horizontal on phone,
// stacked on larger screens — same as before, now a link with states.
export default function VendorCard({ vendor }: { vendor: Vendor }) {
  const closed = !vendor.is_open;
  return (
    <Link
      href={`/v/${vendor.slug}`}
      aria-disabled={closed || undefined}
      className={cn(
        'ring-hair group flex items-center gap-4 rounded-2xl bg-burgundy p-3 transition-[transform,background-color] duration-150 ease-out active:scale-[0.98] md:flex-col md:items-stretch md:p-4',
        'hover:bg-burgundy-hover',
        closed && 'opacity-60',
      )}
    >
      <div className='relative size-24 shrink-0 overflow-hidden rounded-full tab:size-28 md:mx-auto md:size-auto md:w-full md:max-w-[13rem] md:aspect-square'>
        <Image
          src={vendor.image_url}
          alt=''
          fill
          sizes='(min-width: 931px) 208px, 112px'
          className={cn(
            'object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]',
            closed && 'grayscale',
          )}
        />
      </div>
      <div className='min-w-0 flex-1 md:text-center'>
        <p className='truncate text-h3 font-semibold text-white'>{vendor.name}</p>
        {vendor.tagline && (
          <p className='mt-0.5 line-clamp-1 text-meta text-pink/80'>{vendor.tagline}</p>
        )}
        <p className='mt-2 flex items-center gap-1.5 text-caption font-medium md:justify-center'>
          {closed ? (
            <span className='text-white/60'>Closed now</span>
          ) : (
            <>
              <span className='size-1.5 rounded-full bg-ready' aria-hidden />
              <span className='text-white'>Open</span>
              {vendor.prep_minutes != null && (
                <span className='flex items-center gap-1 text-pink/80'>
                  · <Clock className='size-3.5' aria-hidden /> ~{vendor.prep_minutes} min
                </span>
              )}
            </>
          )}
        </p>
      </div>
    </Link>
  );
}
