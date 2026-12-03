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
    question: 'How do I place an order?',
    answer:
      'Pick any player or school sheet, choose a design code and merch style, and add it to your cart. At checkout, enter your delivery address and choose J&T Express, GrabExpress, or Lalamove—no payment yet! Micah will email you the exact shipping quote, and you can send your GCash or Bank Transfer reference under My Orders.',
  },
  {
    question: 'What are the prices and bundle promos?',
    answer:
      'Stickers are ₱25 each (5 for ₱100 or 10 for ₱180). Magnets are ₱35 each (3 for ₱100). Acrylic Keyrings (2.5" × 2.5") are ₱150 (+₱30 for a back design). Tube & Halter Tops (Free Size) are ₱250 (+₱80 back print), and Cropped Round Neck Shirts (S–XL) are ₱400 (+₱80 back print).',
  },
  {
    question: 'Where do you ship?',
    answer:
      'Nationwide across the Philippines via J&T Express. If you are in Metro Manila and want same-day delivery once your order is packed, pick GrabExpress or Lalamove at checkout.',
  },
  {
    question: 'Do you sell actual jerseys?',
    answer:
      'No—we only print illustrated jersey art on glossy stickers, fridge magnets, acrylic keyrings, and custom tops.',
  },
  {
    question: 'Can I rush or cancel an order?',
    answer:
      'Every piece is printed to order, so we cannot accept rush requests. You can cancel from My Orders while waiting for your shipping quote or payment. Once you pay and printing starts, orders are final—so double-check your design code, size, and address first!',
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
