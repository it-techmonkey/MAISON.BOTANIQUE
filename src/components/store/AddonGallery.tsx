'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useStore } from './StoreProvider';

/** The add-on's photographs: one large photo that fits the screen, and small ones below to switch between. */
export default function AddonGallery({ images, name, alt, background }: { images: string[]; name: string; alt: string; background: string }) {
  const { t } = useStore();
  const [index, setIndex] = useState(0);
  return (
    <div className="addon-gallery">
      <div className="addon-gallery__main" style={{ backgroundColor: background }}>
        <Image src={images[index]} alt={index === 0 ? alt : `${name} (${index + 1})`} fill priority sizes="(max-width: 900px) 100vw, 520px" />
      </div>
      {images.length > 1 && (
        <div className="addon-gallery__thumbs" role="group" aria-label={t('Photographs', 'الصور')}>
          {images.map((src, i) => (
            <button key={src} type="button" className="addon-gallery__thumb" aria-pressed={i === index} aria-label={t(`Photograph ${i + 1}`, `الصورة ${i + 1}`)} style={{ backgroundColor: background }} onClick={() => setIndex(i)}>
              <Image src={src} alt="" fill sizes="72px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
