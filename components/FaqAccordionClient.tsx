'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from 'cn';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'How do I order on the website?',
    answer:
      'Browse our UAAP Season 89 catalogues, click any player or school graphic set, choose your design code and merch type, and add it to your cart. At checkout, sign in with Google, enter your delivery details, choose J&T Express, GrabExpress, or Lalamove, wait for Micah to quote your shipping fee, and submit your cashless GCash or Bank Transfer payment reference under My Orders.',
  },
  {
    question: 'How much are the products and sticker/magnet bundles?',
    answer:
      'Stickers are ₱25 each (5 for ₱100 or 10 for ₱180). Magnets are ₱35 each (3 for ₱100). Acrylic Keyrings (approx. 2.5" × 2.5") are ₱150 each (+₱30 for back-to-back print). Tube Tops & Halter Tops (Free Size) are ₱250 each (+₱80 optional back print), and Cropped Round Neck Shirts (S–XL) are ₱400 each (+₱80 optional back print).',
  },
  {
    question: 'Do you ship nationwide?',
    answer:
      'Yes! We ship all throughout the Philippines via J&T Express. For Metro Manila customers who prefer same-day booking once ready, GrabExpress and Lalamove are also available at checkout.',
  },
  {
    question: 'Do you sell actual jerseys?',
    answer:
      'Unfortunately, no — we only sell stickers, fridge magnets, acrylic keyrings, and custom shirt prints featuring our illustrated jersey designs.',
  },
  {
    question: 'What is your Cancellation & No-Rush policy?',
    answer:
      'All items are made-to-order and strictly no rush orders. Once paid and ordered, cancellation is not allowed. Please double-check your design codes, sizes, and shipping details before confirming payment.',
  },
];

export function FaqAccordionClient() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-black overflow-hidden rounded-2xl border border-black bg-white">
      {FAQS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.question}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className={cn(
                'flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors',
                isOpen ? 'bg-[#ADD0E4]/45' : 'bg-white hover:bg-[#FFF9F3]'
              )}
            >
              <span className="font-heading text-base font-bold text-black sm:text-lg">
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  'h-5 w-5 shrink-0 text-black transition-transform duration-200',
                  isOpen && 'rotate-180'
                )}
              />
            </button>
            {isOpen ? (
              <div className="border-t border-black/15 bg-[#FFF9F3] px-6 py-4 text-sm leading-relaxed text-[#3F3F46] sm:text-base">
                {item.answer}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
