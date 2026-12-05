'use client';

import Link from 'next/link';
import {useState, type ComponentProps} from 'react';

// Next also receives the portrait preload when it prefetches the About route.
// Warm that route when someone points to the link or reaches it with the keyboard.
export function AboutNavigationLink({onMouseEnter, onFocus, ...props}: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  return <Link {...props} prefetch={intent ? null : false}
    onMouseEnter={event => {
      setIntent(true);
      onMouseEnter?.(event);
    }}
    onFocus={event => {
      setIntent(true);
      onFocus?.(event);
    }}
  />;
}
