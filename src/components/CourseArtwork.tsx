import React, { useState } from 'react';
import personalFinanceImg from '../assets/images/course_personal_finance_1796894252239.jpg';
import investingMarketsImg from '../assets/images/course_investing_markets_1796894252390.jpg';
import businessEconomicsImg from '../assets/images/course_business_economics_1796894253961.jpg';
import financialLiteracyImg from '../assets/images/course_financial_literacy_1796894254589.jpg';

interface CourseArtworkProps {
  title: string;
  categoryName?: string;
  slug?: string;
  thumbnailUrl?: string | null;
  className?: string;
}

interface ArtworkResolution {
  src: string;
  cropClass: string;
  label: string;
}

function resolveCourseArtwork(
  title: string,
  categoryName = '',
  slug = '',
  thumbnailUrl?: string | null
): ArtworkResolution {
  if (thumbnailUrl && thumbnailUrl.trim().length > 0) {
    return {
      src: thumbnailUrl,
      cropClass: 'object-cover',
      label: title,
    };
  }

  const haystack = `${title} ${categoryName} ${slug}`.toLowerCase();

  if (
    haystack.includes('invest') ||
    haystack.includes('market') ||
    haystack.includes('stock') ||
    haystack.includes('sip') ||
    haystack.includes('crypto') ||
    haystack.includes('asset')
  ) {
    return {
      src: investingMarketsImg,
      cropClass: 'object-cover',
      label: title,
    };
  }

  if (
    haystack.includes('business') ||
    haystack.includes('econom') ||
    haystack.includes('account') ||
    haystack.includes('profit')
  ) {
    return {
      src: businessEconomicsImg,
      cropClass: 'object-cover',
      label: title,
    };
  }

  if (
    haystack.includes('literacy') ||
    haystack.includes('tax') ||
    haystack.includes('scam') ||
    haystack.includes('inflation') ||
    haystack.includes('loan')
  ) {
    return {
      src: financialLiteracyImg,
      cropClass: 'object-cover',
      label: title,
    };
  }

  return {
    src: personalFinanceImg,
    cropClass: 'object-cover',
    label: title,
  };
}

/**
 * Curated editorial artwork frame for CoinEdu courses with a clean geometric fallback.
 */
export const CourseArtwork: React.FC<CourseArtworkProps> = ({
  title,
  categoryName,
  slug,
  thumbnailUrl,
  className = 'aspect-[16/10] w-full',
}) => {
  const [failed, setFailed] = useState(false);
  const artwork = resolveCourseArtwork(title, categoryName, slug, thumbnailUrl);

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#F3F1EC] border border-[#E6E3DC] flex items-end p-5 ${className}`}
      >
        <div
          aria-hidden="true"
          className="absolute -right-6 -top-6 h-28 w-28 rounded-full border border-[#15131B]/10"
        />
        <div
          aria-hidden="true"
          className="absolute right-8 bottom-6 h-12 w-12 rounded-full bg-[#6D28D9]/15"
        />
        <span className="relative text-sm font-semibold text-[#15131B] tracking-tight">
          {categoryName || title}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F3F1EC] ${className}`}>
      <img
        src={artwork.src}
        alt={`${title} subject illustration`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${artwork.cropClass}`}
      />
    </div>
  );
};
